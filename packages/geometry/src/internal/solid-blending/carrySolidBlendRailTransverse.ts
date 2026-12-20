import { CARRY_SOLID_BLEND_RAIL_TURN } from "./CARRY_SOLID_BLEND_RAIL_TURN";
import type { CarrySolidBlendRailV2 } from "./CarrySolidBlendRailV2";
import type { ICarrySolidBlendRailAcross } from "./ICarrySolidBlendRailAcross";
import type { ICarrySolidBlendRailChart } from "./ICarrySolidBlendRailChart";

/** An offset direction may reverse across the offset rail it produced. */
export function carrySolidBlendRailTransverse(
  rail: ICarrySolidBlendRailChart,
  into: ICarrySolidBlendRailAcross,
  sign: number,
  count: number,
): boolean {
  for (let i: number = 0; i < 4 * count; ++i) {
    const clock: number = (CARRY_SOLID_BLEND_RAIL_TURN * i) / (4 * count);
    const [a, b]: CarrySolidBlendRailV2 = rail.at(clock).d1;
    const [x, y]: CarrySolidBlendRailV2 = into.at(clock).p;
    if (sign * (x * b - y * a) <= 0) return false;
  }
  return true;
}
