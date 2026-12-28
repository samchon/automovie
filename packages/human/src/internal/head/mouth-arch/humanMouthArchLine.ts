import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanMouthArch } from "../IHumanMouthArch";
import type { IHumanMouthArchPoint } from "./IHumanMouthArchPoint";
import { humanMouthArchFrame } from "./humanMouthArchFrame";

/**
 * One side of the curve parallel to an arch as chords, from the midline back.
 *
 * A piece is halved until its middle lies within the accuracy of its chord, so a
 * strong bend takes short chords and a weak one long chords.
 *
 * Where the arch bends more sharply than the inset, the parallel curve turns back
 * on itself. It ends there.
 *
 * @param arch The arch.
 * @param inset Distance of the curve inside the arch.
 * @param accuracy Greatest distance between a chord and the curve, in the unit of
 *   the arch.
 */
export function humanMouthArchLine(
  arch: IHumanMouthArch.IArch,
  inset: number,
  accuracy: number,
): IHumanMouthArchPoint[] {
  const at = (origin: number): IHumanMouthArchPoint => ({
    origin,
    ...humanMouthArchFrame(arch, origin, inset),
  });
  const line: IHumanMouthArchPoint[] = [at(0)];
  // The pieces that still wait, the next one last.
  const ends: IHumanMouthArchPoint[] = [at(arch.width / 2)];
  // A quarter of a split interval is the exact midpoint of a child.
  // Keep only the midpoints of intervals that have yet to be visited.
  const middles: (IHumanMouthArchPoint | undefined)[] = [undefined];
  while (ends.length) {
    const from: IHumanMouthArchPoint = line.at(-1)!;
    const to: IHumanMouthArchPoint = ends.at(-1)!;
    const middle: number = (from.origin + to.origin) / 2;
    if (middle > from.origin && middle < to.origin) {
      const half: IHumanMouthArchPoint = middles.at(-1) ?? at(middle);
      const quarter: IHumanMouthArchPoint = at((from.origin + middle) / 2);
      const threeQuarter: IHumanMouthArchPoint = at((middle + to.origin) / 2);
      if (
        Math.max(
          distance(quarter, from, to),
          distance(half, from, to),
          distance(threeQuarter, from, to),
        ) > accuracy
      ) {
        middles[ends.length - 1] = threeQuarter;
        middles.push(quarter);
        ends.push(half);
        continue;
      }
    }
    if (
      (to.lateral - from.lateral) * (from.along[0] + to.along[0]) +
        (to.depth - from.depth) * (from.along[1] + to.along[1]) < 0
    )
      return line;
    line.push(to);
    ends.pop();
    middles.pop();
  }
  return line;
}

/** Distance of a place from the chord between two others. */
function distance(
  place: IHumanMouthArchPoint,
  from: IHumanMouthArchPoint,
  to: IHumanMouthArchPoint,
): number {
  const [x, y]: [number, number] = [
    to.lateral - from.lateral,
    to.depth - from.depth,
  ];
  const [u, v]: [number, number] = [
    place.lateral - from.lateral,
    place.depth - from.depth,
  ];
  const square: number = x * x + y * y;
  const share: number = square > 0
    ? Math.max(0, Math.min(1, (u * x + v * y) / square))
    : 0;
  return AutoMovieGeometryMath.hypot(u - share * x, v - share * y);
}
