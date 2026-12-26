import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/**
 * Lay a movement at a second on the roots to which the masses have been moved. The joints keep their curves.
 *
 * Every target of a moved body begins there, whether or not it opens the root. From the first way it
 * would lead the body to the nearest place that serves the target, although that place is no part of
 * the movement, and the mass would then have to go there and back.
 *
 * @param pieces The movement as far as it is led.
 * @param moved The pieces of the bodies whose mass was moved, for their whole time.
 * @param bodies Those bodies.
 */
export function underMoved(
  pieces: readonly IAutoMovieResolvedPieces[],
  moved: readonly IAutoMovieResolvedPieces[],
  bodies: ReadonlySet<number>,
  second: number,
): readonly IAutoMovieResolvedPieces[] {
  if (bodies.size === 0) return pieces;
  const out: IAutoMovieResolvedPieces[] = pieces.filter(({ body }) => !bodies.has(body));
  for (const body of bodies) {
    const coordinates = pieces.find((one) =>
      one.body === body && one.interval.start <= second && second <= one.interval.end)?.coordinates;
    for (const piece of moved)
      if (piece.body === body) out.push(coordinates === undefined ? piece : { ...piece, coordinates });
  }
  return out;
}
