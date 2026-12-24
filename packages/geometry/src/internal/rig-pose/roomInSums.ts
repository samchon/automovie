import type { IAutoMovieRigRange } from "@automovie/interface";

import { roomOf } from "../rig-room/roomOf";
import { sumOf } from "../rig-room/sumOf";
import type { INumberedRig } from "./INumberedRig";

/**
 * What a coordinate may be while all others keep their values: its own range at this pose, and
 * what every range that it shares with others leaves to it.
 *
 * A share of a range is read where the coordinate counts once and by its own value. Where the
 * bounds pass each other its own range counts.
 */
export function roomInSums(
  rig: INumberedRig,
  coordinate: number,
  values: ArrayLike<number>,
): IAutoMovieRigRange {
  const own: IAutoMovieRigRange = roomOf(rig, coordinate, values);
  let { least, most } = own;
  for (const coupling of rig.couplings) {
    if (coupling.type !== "sum" || coupling.least === coupling.most) continue;
    const { coordinates, factors, tables, times } = coupling;
    const slot: number = coordinates.indexOf(coordinate);
    if (
      slot < 0 ||
      slot !== coordinates.lastIndexOf(coordinate) ||
      factors[slot] === 0 ||
      tables?.[slot] ||
      (times?.[slot] ?? -1) >= 0
    )
      continue;
    const rest: number = sumOf(coupling, values, slot).value;
    const bounds: readonly number[] = [coupling.least, coupling.most].map(
      (bound) => (bound - rest) / factors[slot]!,
    );
    least = Math.max(least, Math.min(...bounds));
    most = Math.min(most, Math.max(...bounds));
  }
  return least <= most ? { least, most } : own;
}
