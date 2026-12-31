import type { IPartSolid } from "./IPartSolid";
import type { PartFinish } from "./PartFinish";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";

/**
 * A box about its middle.
 *
 * @param size Its width along `x`, height along `y` and depth along `z`, metres.
 * @param at Its middle.
 */
export function boxSolid(
  material: IPartSolid["material"],
  size: readonly [PartMeasure, PartMeasure, PartMeasure],
  at: PartPoint,
  options: PartFinish & Pick<IPartSolid, "turn" | "copies"> = {},
): IPartSolid {
  const [width, height, depth] = size;
  return { ...options, material, at, shape: { type: "box", width, height, depth } };
}
