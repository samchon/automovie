import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedParted,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { IPlaceState } from "./IPlaceState";
import { readPlace } from "./readPlace";

/**
 * Read the links of a body that are off at one second and side, or say why one has no
 * place.
 *
 * At the second at which a link comes off it is still on when read from the left.
 */
export function partedAt(
  own: IAutoMovieResolvedPieces | undefined,
  second: number,
  side: AutoMovieCompilerSide,
): readonly IAutoMovieResolvedParted[] | string {
  const parted: IAutoMovieResolvedParted[] = [];
  for (const { link, place, attitude } of own?.parted ?? []) {
    const begin: number = place.times[0]!;
    if (
      begin > second ||
      (begin === second && side === "left" && begin > own!.interval.start)
    )
      continue;
    const read: IPlaceState | string = readPlace(place, attitude, second, side);
    if (typeof read === "string") return read;
    parted.push({ link, frame: read.at, velocity: read.velocity });
  }
  return parted;
}
