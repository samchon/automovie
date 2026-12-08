import { CARRY_SOLID_BLEND_RAIL_TURN } from "./CARRY_SOLID_BLEND_RAIL_TURN";

export function carrySolidBlendRailInterval(c: number, count: number): number {
  const turns: number = c / CARRY_SOLID_BLEND_RAIL_TURN;
  return Math.min(count - 1, Math.floor((turns - Math.floor(turns)) * count));
}
