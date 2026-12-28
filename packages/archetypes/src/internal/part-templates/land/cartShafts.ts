import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { CART_SIZE } from "./CART_SIZE";
import type { CartPaint } from "./CartPaint";

/**
 * Two level shafts ahead of a two-wheeler, each on a strut from an upper front corner of its floor.
 *
 * @param half The middle of each from the middle of the carrier, metres.
 * @param height Their middles above the ground, metres.
 * @param from Their rear ends ahead of the axle, metres.
 * @param to Their front ends ahead of the axle, metres.
 * @param corner The corner on the left, which lies lower than the shafts.
 */
export function cartShafts(
  half: PartMeasure,
  height: PartMeasure,
  from: PartMeasure,
  to: PartMeasure,
  corner: PartPoint,
  paint: CartPaint,
): Readonly<Record<string, IPartSolid>> {
  const radius: PartMeasure = times(0.5, CART_SIZE.shaftDiameter);
  const wood = { ...BY_VOLUME, color: paint.wood };
  const solids: Record<string, IPartSolid> = {};
  for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
    const end: PartPoint = [times(sign, half), height, from];
    solids[`shaft${side}`] = tubeSolid("ash", [radius, 0], minus(to, from), end, {
      ...wood,
      turn: facing("+z"),
    });
    solids[`strut${side}`] = barSolid(
      "ash",
      [radius, 0],
      [times(sign, corner[0]), corner[1], corner[2]],
      end,
      wood,
    );
  }
  return solids;
}
