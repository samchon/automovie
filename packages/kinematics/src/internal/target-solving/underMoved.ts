import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/**
 * Lay a movement on the roots to which the masses have been moved. The joints keep their curves.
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
): readonly IAutoMovieResolvedPieces[] {
  if (bodies.size === 0) return pieces;
  const out: IAutoMovieResolvedPieces[] = pieces.filter(
    ({ body }) => !bodies.has(body),
  );
  for (const body of bodies) {
    const earlier = (
      a: IAutoMovieResolvedPieces,
      b: IAutoMovieResolvedPieces,
    ) => a.interval.start -
      b.interval.start;
    const joints = pieces.filter((one) => one.body === body).sort(earlier);
    let first = 0;
    for (const piece of moved.filter((one) => one.body === body).sort(
      earlier,
    )) {
      const { start, end } = piece.interval;
      while (first < joints.length && joints[first]!.interval.end <= start)
        ++first;
      let at = start;
      // Adjoining targets read opposite sides of the same cut. Keep both
      // sets of joints even when the mass has a single uninterrupted path.
      for (let i = first; i < joints.length && at < end; ++i) {
        const { interval, coordinates, still } = joints[i]!;
        if (interval.start >= end) break;
        if (interval.end <= at) continue;
        if (interval.start > at)
          out.push({ ...piece, interval: { start: at, end: interval.start } });
        const left = Math.max(at, interval.start);
        at = Math.min(end, interval.end);
        out.push({
          ...piece,
          interval: { start: left, end: at },
          coordinates,
          still,
        });
      }
      if (at === start) out.push(piece);
      else if (at < end) out.push({ ...piece, interval: { start: at, end } });
    }
  }
  return out;
}
