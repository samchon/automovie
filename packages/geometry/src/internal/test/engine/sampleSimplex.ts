import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Evenly spread points of a chord or a triangle, its corners included. */
export function sampleSimplex(
  corners: readonly Readonly<AutoMovieVector3Tuple>[],
  steps: number = 6,
): AutoMovieVector3Tuple[] {
  const [a, b, c = b!] = corners as readonly [
    Readonly<AutoMovieVector3Tuple>,
    Readonly<AutoMovieVector3Tuple>,
    Readonly<AutoMovieVector3Tuple>?,
  ];
  const points: AutoMovieVector3Tuple[] = [];
  for (let i: number = 0; i <= steps; ++i)
    for (let j: number = 0; i + j <= steps && (j === 0 || corners.length === 3); ++j) {
      const [u, v, w] = [(steps - i - j) / steps, i / steps, j / steps] as const;
      points.push([
        a[0] * u + b[0] * v + c[0] * w,
        a[1] * u + b[1] * v + c[1] * w,
        a[2] * u + b[2] * v + c[2] * w,
      ]);
    }
  return points;
}
