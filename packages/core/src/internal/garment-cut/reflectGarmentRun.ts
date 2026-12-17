import type { IAutoMovieVector2 } from "@automovie/interface";

/**
 * Lay the mirror image of a run between two points as far apart as its ends.
 *
 * GarmentCode d449629979, `pygarment/garmentcode/operators.py`,
 * `curve_match_tangents` and `assets/garment_programs/sleeves.py`,
 * `ArmholeCurve` 56-101: the sleeve cap starts as the armhole reflected and is
 * changed until both have one length. A whole reflected run has it already.
 */
export function reflectGarmentRun(
  source: readonly IAutoMovieVector2[],
  from: IAutoMovieVector2,
  to: IAutoMovieVector2,
): IAutoMovieVector2[] {
  const direct = (
    a: IAutoMovieVector2,
    b: IAutoMovieVector2,
  ): IAutoMovieVector2 => {
    const size: number = Math.hypot(b.x - a.x, b.y - a.y);
    return { x: (b.x - a.x) / size, y: (b.y - a.y) / size };
  };
  const start: IAutoMovieVector2 = source[0]!;
  const u: IAutoMovieVector2 = direct(start, source.at(-1)!);
  const v: IAutoMovieVector2 = direct(from, to);
  return source.map((p, i) => {
    if (i === 0) return from;
    if (i === source.length - 1) return to;
    const x: number = p.x - start.x;
    const y: number = p.y - start.y;
    const along: number = x * u.x + y * u.y;
    const aside: number = u.x * y - u.y * x;
    return {
      x: from.x + along * v.x + aside * v.y,
      y: from.y + along * v.y - aside * v.x,
    };
  });
}
