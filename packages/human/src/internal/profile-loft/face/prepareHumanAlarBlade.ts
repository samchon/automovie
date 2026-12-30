import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IHumanNose } from "./IHumanNose";

/**
 * Draw the lateral support of the ala around the basal opening.
 *
 * Sweep the measured blade thickness along the closed outline. At a
 * transverse station the farthest point of a segment's offset belongs
 * to an end circle or to the parallel tangent between the two circles.
 * The opening can have several crossings on a custom contour.
 */
export function prepareHumanAlarBlade(
  { half, rim, nostril: { ahead, left } }: IHumanNose,
  profile: readonly AutoMovieVector2Tuple[],
): (level: number) => number {
  const width: number = 2 * rim;
  const square: number = width * width;
  const segments = profile.map(([a, x], i) => {
    const [b, y] = profile[(i + 1) % profile.length]!;
    const run: number = b - a;
    const rise: number = y - x;
    const length: number = Math.sqrt(run * run + rise * rise);
    // The exterior normal must point laterally regardless of winding.
    const offset: number = run === 0 ? 0 : width * Math.sign(run) * rise / length;
    return { a, x, run, rise, offset };
  });
  return (level) => {
    const station: number = level - ahead;
    let outside = -left;
    for (const { a, x, run, rise, offset } of segments) {
      const d: number = station - a;
      if (Math.abs(d) <= width)
        outside = Math.max(outside, x + Math.sqrt(square - d * d));
      if (run === 0) continue;
      const t: number = (d + offset) / run;
      if (t > 0 && t < 1)
        outside = Math.max(outside, x + t * rise + Math.sqrt(Math.max(0, square - offset * offset)));
    }
    // A measured breadth limits the available wall. The cut itself
    // keeps the supplied outline, including an overlarge opening.
    return Math.min(half, left + outside);
  };
}
