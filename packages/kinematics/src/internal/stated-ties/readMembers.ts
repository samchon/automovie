import { takeStaged } from "../staged-answers/takeStaged";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IComparison } from "../statement-measuring/IComparison";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { relateHold } from "../statement-measuring/relateHold";
import { sumCoordinates } from "../statement-measuring/sumCoordinates";
import { tellMeasured } from "../statement-measuring/tellMeasured";

/**
 * Read what a stated tie ties on one pose, one value and one change for each member.
 *
 * A turn counts on beyond half a turn, by whole turns, to the value nearest to `around`. It is
 * exact while the frames turn about one axis against each other.
 *
 * @returns `null` when a body or a frame has no place, which is told.
 */
export function readMembers(
  scene: IMeasuringScene,
  { tie, holds, around }: Pick<Extract<StatementAsk, { readonly type: "tie" }>, "tie" | "holds" | "around">,
  statement: number,
  findings: StagedFinding[],
): IComparison | null {
  const value: Float64Array = new Float64Array(tie.members.length);
  const change: Float64Array[] = [];
  let drifts: boolean = true;
  for (const [index, member] of tie.members.entries()) {
    if (member.type === "coordinate") {
      const seen: IComparison | null = sumCoordinates(scene, member.use);
      if (seen === null) {
        const { id } = scene.placing.bodies[member.use.body]!.rig.rig;
        findings.push(
          tellMeasured(
            statement,
            "missing",
            `The coordinates of ${id}`,
            `A tie reads a coordinate of ${id}, which has no pose at this moment.`,
            "Place that body first, or end the coupling while it is present.",
          ),
        );
        return null;
      }
      value[index] = seen.value[0]!;
      change.push(seen.change[0]!);
      drifts &&= seen.drifts;
      continue;
    }
    const { ask, direction } = holds.find((one) => one.member === index)!;
    const seen: IComparison | null = takeStaged(
      relateHold(scene, ask, null),
      findings,
    );
    if (seen === null) return null;
    const own: number = seen.value[direction]!;
    value[index] = direction < 3 || around === null
      ? own
      : own + ROUND * Math.round((around[index]! - own) / ROUND);
    change.push(seen.change[direction]!);
    drifts &&= seen.drifts;
  }
  return { value, change, drifts };
}

/** Degrees of a whole turn. */
const ROUND: number = 360;
