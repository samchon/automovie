import type { IAutoMovieRigRange } from "@automovie/interface";

import { roomOf } from "../rig-room/roomOf";
import { shareOf } from "../rig-room/shareOf";
import type { INumberedRig } from "./INumberedRig";

/**
 * What a coordinate may be while all others keep their values: its own range at this pose, and
 * what every range that it shares with others leaves to it.
 *
 * A share of a range is read where the sum is a straight line of the coordinate. Where the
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
    const read: ReturnType<typeof shareOf> = shareOf(
      coupling,
      coordinate,
      values,
    );
    if (read === null || read.share === 0) continue;
    const bounds: readonly number[] = [coupling.least, coupling.most].map(
      (bound) => (bound - read.rest) / read.share,
    );
    least = Math.max(least, Math.min(...bounds));
    most = Math.min(most, Math.max(...bounds));
  }
  return least <= most ? { least, most } : own;
}
