import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import { HUMAN_JOINT_TURNS } from "../humanoid-rom/HUMAN_JOINT_TURNS";
import type { IHumanFlexedCeiling } from "../humanoid-rom/IHumanFlexedCeiling";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { IHumanJointTurn } from "../humanoid-rom/IHumanJointTurn";
import type { IFigureTurn } from "./IFigureTurn";
import type { PreparedFigureTurns } from "./PreparedFigureTurns";
import { flexedRow } from "./flexedRow";
import { readSwingRows } from "./readSwingRows";

/**
 * The turn that comes with the bend of a joint, such as that of the shin under the thigh.
 *
 * The clinical angle is the whole turn, and its range is that of the whole. In the rig it is the
 * sum of two turns about one axis: one follows the bend by the measured table, and the free one
 * has what the whole range leaves. All three are straight between the same rows, so the sum
 * keeps the whole range exactly.
 *
 * Nothing was measured beyond the last row of the table, so its turn is held from there on. For the
 * shin these are the bends from 120 degrees.
 *
 * @returns `null` for an axis that no table leads.
 */
export function figureTurn(
  bone: string,
  axis: ClinicalAxis,
  limits: IHumanJointLimits,
  prepared?: PreparedFigureTurns,
): IFigureTurn | null {
  const law: IHumanJointTurn | undefined = HUMAN_JOINT_TURNS.find(
    (one) => one.bone === bone && one.axis === axis,
  );
  if (!law) return null;
  const known = prepared?.get(law);
  if (known?.[0] === limits) return known[1];
  const range = limits[axis];
  const leading = limits[law.by];
  if (!range || !leading) return null;
  const { by, rows } = law;
  const flexed: IHumanFlexedCeiling | null | undefined =
    by === "flexion" && axis === "twist" ? limits.twistFlexed : null;
  const measured = rows.map(({ at, turn }) => ({ angle: at, follower: turn }));
  const turnAt = (angle: number): number => readSwingRows(measured, angle);

  // The ceiling changes slope at zero and at positive flexion. Merge
  // these corners with the ordered measurements, keeping each tie once.
  const { min, max } = leading;
  const knots = [{ leader: min, follower: turnAt(min) }];
  let least = knots[0]!.follower;
  let most = least;
  const append = (leader: number, follower: number): void => {
    knots.push({ leader, follower });
    least = Math.min(least, follower);
    most = Math.max(most, follower);
  };
  if (min < max) {
    let next = 0;
    const reach = (end: number): void => {
      while (next < measured.length && measured[next]!.angle < end) {
        const row = measured[next++]!;
        if (row.angle > min) append(row.angle, row.follower);
      }
      const knot = measured[next];
      if (knot?.angle === end) {
        append(end, knot.follower);
        ++next;
      } else append(end, turnAt(end));
    };
    if (flexed) {
      if (min < 0 && max > 0) reach(0);
      if (min < flexed.flexion && flexed.flexion < max) reach(flexed.flexion);
    }
    reach(max);
  }
  const id = `${axis}Follows`;
  const result: IFigureTurn = {
    id,
    by,
    at: turnAt,
    range: { least, most },
    coupling: knots.length === 1
      ? null
      : {
          type: "table",
          id: `${bone}.${id}`,
          leader: { of: bone, axis: by },
          follower: { of: bone, axis: id },
          rows: knots,
        },
    rows: knots.map(({ leader, follower }) => flexedRow(range, flexed, leader, follower)),
  };
  prepared?.set(law, [limits, result]);
  return result;
}
