import type { IAutoMovieRigRangeBy } from "@automovie/interface";

import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import { HUMAN_JOINT_TURNS } from "../humanoid-rom/HUMAN_JOINT_TURNS";
import type { IHumanFlexedCeiling } from "../humanoid-rom/IHumanFlexedCeiling";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { IHumanJointTurn } from "../humanoid-rom/IHumanJointTurn";
import type { IFigureTurn } from "./IFigureTurn";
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
): IFigureTurn | null {
  const law: IHumanJointTurn | undefined = HUMAN_JOINT_TURNS.find(
    (one) => one.bone === bone && one.axis === axis,
  );
  const [range, leading] = [limits[axis], law && limits[law.by]];
  if (!law || !range || !leading) return null;
  const { by, rows } = law;
  const flexed: IHumanFlexedCeiling | null | undefined =
    by === "flexion" && axis === "twist" ? limits.twistFlexed : null;
  const inside = (at: number): boolean => at > leading.min && at < leading.max;
  const places: readonly number[] = [
    ...new Set([
      leading.min,
      ...[...rows.map(({ at }) => at), ...(flexed ? [0, flexed.flexion] : [])].filter(inside),
      leading.max,
    ]),
  ].sort((a, b) => a - b);
  const turnAt = (at: number): number =>
    readSwingRows(rows.map((row) => ({ angle: row.at, follower: row.turn })), at);
  const turns: readonly number[] = places.map(turnAt);
  const id: string = `${axis}Follows`;
  return {
    id,
    by,
    at: turnAt,
    range: { least: Math.min(...turns), most: Math.max(...turns) },
    coupling: places.length === 1 ? null : {
      type: "table",
      id: `${bone}.${id}`,
      leader: { of: bone, axis: by },
      follower: { of: bone, axis: id },
      rows: places.map((leader, index) => ({ leader, follower: turns[index]! })),
    },
    rows: places.map((at, index): IAutoMovieRigRangeBy.IRow => {
      const share: number = flexed
        ? Math.min(1, Math.max(0, at / flexed.flexion))
        : 0;
      const [least, most]: readonly [number, number] = [
        range.min + share * ((flexed?.min ?? range.min) - range.min),
        range.max + share * ((flexed?.max ?? range.max) - range.max),
      ];
      return { at, least: least - turns[index]!, most: most - turns[index]! };
    }),
  };
}
