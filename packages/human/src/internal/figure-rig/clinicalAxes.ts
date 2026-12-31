import type {
  IAutoMovieRigAxis,
  IAutoMovieRigRangeBy,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import type { IHumanAngleRange } from "../humanoid-rom/IHumanAngleRange";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { IFigureTurn } from "./IFigureTurn";
import type { PreparedFigureTurns } from "./PreparedFigureTurns";
import { coneRows } from "./coneRows";
import { encloseRange } from "./encloseRange";
import { figureTurn } from "./figureTurn";
import { flexedRow } from "./flexedRow";

/**
 * The turns of a joint of a person, each by the angle that the clinic reads.
 *
 * An axis without a range is left out. A turn that comes with a bend stands before the free one
 * about the same axis, and its id ends in `Follows`. The rest always lies in the range: a body that
 * was measured in a posture can stand in it.
 *
 * The rig of the figure and that of the drawn skin both state their joints by this. They differ in
 * the frames of their links, so in the directions, and in the posture at which they rest.
 *
 * @param order The axes from the parent to the child.
 * @param directionOf Direction about which the clinical value rises, in the frame of the joint.
 * @param restOf Clinical angle at rest.
 */
export function clinicalAxes({ bone, limits, order, directionOf, restOf, prepared }: {
  readonly prepared?: PreparedFigureTurns;
  readonly bone: string;
  readonly limits: IHumanJointLimits;
  readonly order: readonly ClinicalAxis[];
  readonly directionOf: (name: ClinicalAxis) => IAutoMovieVector3;
  readonly restOf: (name: ClinicalAxis) => number;
}): readonly IAutoMovieRigAxis[] {
  return order.flatMap((name): readonly IAutoMovieRigAxis[] => {
    const range: IHumanAngleRange | null = limits[name];
    if (range === null) return [];
    const turn: IFigureTurn | null = figureTurn(bone, name, limits, prepared);
    const direction: IAutoMovieVector3 = directionOf(name);
    const { flexion, twistFlexed } = limits;
    let rows: readonly IAutoMovieRigRangeBy.IRow[] | null = null;
    if (turn) rows = turn.rows;
    else if (name === "abduction") rows = coneRows(limits);
    else if (name === "twist" && flexion && twistFlexed)
      rows = flexion.min === flexion.max
        ? [flexedRow(range, twistFlexed, flexion.min, 0)]
        : [
            { at: 0, least: range.min, most: range.max },
            { at: twistFlexed.flexion, least: twistFlexed.min ?? range.min, most: twistFlexed.max },
          ];
    const fixed: IAutoMovieRigRangeBy.IRow | undefined = rows?.length === 1 ? rows[0] : undefined;
    const taken: number = turn ? turn.at(fixed?.at ?? restOf(turn.by)) : 0;
    const rest: number = restOf(name) - taken;
    return [
      ...(turn
        ? [{ id: turn.id, motion: "turn", direction, range: turn.range, rest: taken } as const]
        : []),
      {
        id: name,
        motion: "turn",
        direction,
        range: encloseRange(
          fixed ? { least: fixed.least, most: fixed.most } : { least: range.min, most: range.max },
          rest,
          ...(rows ?? []).flatMap(({ least, most }) => [least, most]),
        ),
        rest,
        ...(rows && rows.length > 1
          ? { rangeBy: { coordinate: { of: bone, axis: turn?.by ?? "flexion" }, rows } }
          : {}),
      },
    ];
  });
}
