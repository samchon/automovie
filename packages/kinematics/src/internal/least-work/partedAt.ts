import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedParted,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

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
  speeds = true,
): readonly IAutoMovieResolvedParted[] | string {
  const parted: IAutoMovieResolvedParted[] = [];
  for (const { link, place, attitude } of own?.parted ?? []) {
    const begin: number = place.times[0]!;
    if (
      begin > second ||
      (begin === second && side === "left" && begin > own!.interval.start)
    )
      continue;
    const read = readPlace(place, attitude, second, side, speeds);
    if (typeof read === "string") return read;
    parted.push({ link, frame: read.at, velocity: read.velocity });
  }
  return parted;
}
