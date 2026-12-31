import type { ILoftStand } from "./ILoftStand";
import { cellOnLoft } from "./cellOnLoft";
import { rescaleLoftStation } from "./rescaleLoftStation";

/** Cell index of a part at a place along it and a share around it, without interpolating or framing the point. */
export function cellOnStand(
  { part: { solid }, chart }: ILoftStand,
  along: number,
  turn: number,
): number {
  return cellOnLoft(chart, rescaleLoftStation(solid, along, true), turn);
}
