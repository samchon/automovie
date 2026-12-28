import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { carryingFrame } from "./carryingFrame";
import { movementIndex } from "./movementIndex";
import { wayToLink } from "./wayToLink";

/**
 * List by body the coordinates that a reading has to know, with those that carry the holders of its bodies.
 *
 * A coordinate beside the way from the root to a link moves nothing on that way, so its curve is not read.
 *
 * @param whole Bodies that count whole, such as those of a mass. They are left out here, and so is a body that no
 * entry names, because {@link poseBody} reads all of what it does not find.
 */
export function coordinatesOnWay(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  whole: ReadonlySet<number> = new Set(),
  holdersByBody: ReadonlyMap<number, ReadonlySet<number>> = movementIndex({ pieces }).holders,
): ReadonlyMap<number, ReadonlySet<number>> {
  const found: Map<number, Set<number>> = new Map();
  const bodies: Set<number> = new Set(whole);
  const add = (
    { body, coordinates }: IAutoMovieResolvedPart.IUnknown,
  ): void => {
    bodies.add(body);
    if (whole.has(body)) return;
    const own: Set<number> = found.get(body) ?? new Set();
    found.set(body, own);
    for (const coordinate of coordinates) own.add(coordinate);
  };
  unknowns.forEach(add);
  // A set is read on while it grows, so the holder of a holder is found as well.
  for (const body of bodies) {
    const holders: ReadonlySet<number> | undefined = holdersByBody.get(body);
    if (holders === undefined) continue;
    for (const holder of holders) {
      const frame: ReturnType<typeof carryingFrame> = carryingFrame(
        staging,
        holder,
        body,
      );
      if (frame !== null) add(wayToLink(staging, frame.body, frame.link));
    }
  }
  return found;
}
