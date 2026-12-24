import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Measure where on a straight level way a footprint first and last lies within its
 * breadth. The footprint is any outline: hollow towards the way, a line or one point.
 *
 * The nearest place of the footprint is on its border, or it is the start of the way when
 * that lies inside. So each edge is cut to the strip of the way (Liang and Barsky, A New
 * Concept and Method for Line Clipping, ACM Transactions on Graphics 3(1), 1984), and both
 * ends of the way are counted against the edges by the even-odd rule.
 *
 * @param forward The level unit direction of the way.
 * @returns Metres from the start of the way, or null when the footprint is never met.
 */
export function passageStretch(
  footprint: readonly IAutoMovieVector3[], from: IAutoMovieVector3, forward: IAutoMovieVector3,
  distance: number, breadth: number,
): { start: number; end: number } | null {
  /** Each corner as metres along the way and metres beside it. */
  const corners: { along: number; beside: number }[] = footprint.map(
    (corner) => {
      const x: number = corner.x - from.x;
      const z: number = corner.z - from.z;
      return {
        along: x * forward.x + z * forward.z,
        beside: x * forward.z - z * forward.x,
      };
    },
  );
  const half: number = breadth / 2;
  let start: number = Infinity;
  let end: number = -Infinity;
  let within: boolean = false;
  let beyond: boolean = false;
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % corners.length]!;
    const along: number = b.along - a.along;
    const beside: number = b.beside - a.beside;
    if (a.beside > 0 !== b.beside > 0) {
      const crossed: number = a.along - along * (a.beside / beside);
      if (crossed > 0) within = !within;
      if (crossed > distance) beyond = !beyond;
    }
    let low: number = 0;
    let high: number = 1;
    // Each bound holds where its excess, which grows by the rate along the edge, is not above zero.
    for (const [excess, rate] of [
      [a.beside - half, beside],
      [-a.beside - half, -beside],
      [-a.along, -along],
      [a.along - distance, along],
    ] as const) {
      if (rate > 0) high = Math.min(high, -excess / rate);
      else if (rate < 0) low = Math.max(low, -excess / rate);
      else if (excess > 0) high = -Infinity;
    }
    if (low > high) continue;
    for (const share of [low, high]) {
      const place: number = Math.max(
        0,
        Math.min(distance, share === 1 ? b.along : a.along + along * share),
      );
      start = Math.min(start, place);
      end = Math.max(end, place);
    }
  }
  if (within) start = 0;
  if (beyond) end = distance;
  // A way that ends inside, without crossing the border, lies in the footprint as a whole.
  if (within) end = Math.max(end, 0);
  if (beyond) start = Math.min(start, distance);
  return start <= end ? { start, end } : null;
}
