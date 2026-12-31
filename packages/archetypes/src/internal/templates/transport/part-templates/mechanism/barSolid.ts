import type { IPartSolid } from "./IPartSolid";
import type { PartFinish } from "./PartFinish";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import { spanning } from "./spanning";

/**
 * A round bar from the middle of one end to that of the other, the lower one first.
 *
 * @param radii Its outer and its inner radius, metres; the inner one is 0 for a solid bar.
 */
export function barSolid(
  material: IPartSolid["material"],
  radii: readonly [outer: PartMeasure, inner: PartMeasure],
  from: PartPoint,
  to: PartPoint,
  options: PartFinish = {},
): IPartSolid {
  const end = { outer: radii[0], inner: radii[1] };
  return {
    ...options,
    material,
    at: [0, 0, 0],
    shape: { ...spanning(from, to), wall: { from: end, to: end } },
  };
}
