import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IHumanEyelidArches } from "./IHumanEyelidArches";

/**
 * Sample a closed palpebral loop from paired upper and lower frontal arches.
 *
 * Mathematical basis:
 * - Each arch is evaluated as a C1 finite-difference cubic Hermite spline in
 *   lateral coordinate `z`, assigning each interior knot the unweighted mean of
 *   its adjacent interval secant slopes (exact for linear spans on non-uniform
 *   knots) and one-sided secant slopes at both canthal endpoints.
 * - When `tipFilletMm > 0`, four explicit discrete Laplacian smoothing passes
 *   round the two canthal cusps with spatially localized weight
 *   `w(d) = 0.25 * (1 - d / tipFilletMm)^2` for `d < tipFilletMm`. Because
 *   `2 * w <= 0.5 < 1`, each step satisfies CFL stability and the discrete
 *   maximum principle (no overshoot), and `w` vanishes C1 at `d = tipFilletMm`.
 *
 * Provisional limitations: the unweighted secant tangent does not guarantee
 * monotone non-overshooting interpolation on abrupt knot steps (unlike
 * Fritsch-Carlson), and the fixed 4-pass discrete Laplacian depends on
 * `samplesPerArch`. Replace with a sampling-invariant analytical canthal fillet
 * or anatomical tarsal-margin curve when retiring specimen control tables.
 */
export function sampleHumanEyelidArches(
  arches: IHumanEyelidArches,
  samplesPerArch: number,
): AutoMovieVector2Tuple[] {
  if (arches.upper.length < 2 || arches.lower.length < 2)
    throw new Error("eyelid arches require at least two control points per lid");
  if (!Number.isInteger(samplesPerArch) || samplesPerArch < 2)
    throw new Error(
      "eyelid arch sampling requires an integer count of at least two samples per arch",
    );
  if (arches.tipFilletMm < 0)
    throw new Error("eyelid tipFilletMm must be non-negative");
  assertStrictlyIncreasingLateral(arches.upper, "upper");
  assertStrictlyIncreasingLateral(arches.lower, "lower");
  const z0: number = arches.upper[0]![0];
  const z1: number = arches.upper.at(-1)![0];
  const evalArch: (
    pts: readonly AutoMovieVector2Tuple[],
    z: number,
  ) => number = (pts: readonly AutoMovieVector2Tuple[], z: number): number => {
    if (z <= pts[0]![0]) return pts[0]![1];
    if (z >= pts.at(-1)![0]) return pts.at(-1)![1];
    let i: number = 0;
    while (i + 1 < pts.length - 1 && pts[i + 1]![0] < z) ++i;
    const p0: AutoMovieVector2Tuple = pts[Math.max(0, i - 1)]!;
    const p1: AutoMovieVector2Tuple = pts[i]!;
    const p2: AutoMovieVector2Tuple = pts[i + 1]!;
    const p3: AutoMovieVector2Tuple = pts[Math.min(pts.length - 1, i + 2)]!;
    const h: number = p2[0] - p1[0];
    const t: number = (z - p1[0]) / h;
    const slope: (
      a: AutoMovieVector2Tuple,
      b: AutoMovieVector2Tuple,
      c: AutoMovieVector2Tuple,
    ) => number = (
      a: AutoMovieVector2Tuple,
      b: AutoMovieVector2Tuple,
      c: AutoMovieVector2Tuple,
    ): number => {
      if (a === b) return (c[1] - b[1]) / (c[0] - b[0]);
      if (b === c) return (b[1] - a[1]) / (b[0] - a[0]);
      const m1: number = (b[1] - a[1]) / (b[0] - a[0]);
      const m2: number = (c[1] - b[1]) / (c[0] - b[0]);
      return 0.5 * (m1 + m2);
    };
    const m1: number = slope(p0, p1, p2) * h;
    const m2: number = slope(p1, p2, p3) * h;
    const t2: number = t * t;
    const t3: number = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * p1[1] +
      (t3 - 2 * t2 + t) * m1 +
      (-2 * t3 + 3 * t2) * p2[1] +
      (t3 - t2) * m2
    );
  };

  const raw: AutoMovieVector2Tuple[] = [];
  for (let k: number = 0; k < samplesPerArch; ++k) {
    const share: number = k / samplesPerArch;
    const z: number = z1 + (z0 - z1) * share;
    raw.push([z, evalArch(arches.upper, z)]);
  }
  for (let k: number = 0; k < samplesPerArch; ++k) {
    const share: number = k / samplesPerArch;
    const z: number = z0 + (z1 - z0) * share;
    raw.push([z, evalArch(arches.lower, z)]);
  }

  const fil: number = arches.tipFilletMm;
  if (fil === 0) return raw;
  const n: number = raw.length;
  let pts: AutoMovieVector2Tuple[] = raw;
  for (let pass: number = 0; pass < 4; ++pass) {
    pts = pts.map(
      (p: AutoMovieVector2Tuple, idx: number): AutoMovieVector2Tuple => {
        const dTip: number = Math.min(Math.abs(p[0] - z0), Math.abs(p[0] - z1));
        if (dTip >= fil) return p;
        const w: number = (1 - dTip / fil) ** 2 * 0.25;
        const prev: AutoMovieVector2Tuple = pts[(idx - 1 + n) % n]!;
        const next: AutoMovieVector2Tuple = pts[(idx + 1) % n]!;
        return [
          p[0] * (1 - 2 * w) + (prev[0] + next[0]) * w,
          p[1] * (1 - 2 * w) + (prev[1] + next[1]) * w,
        ];
      },
    );
  }
  return pts;
}

function assertStrictlyIncreasingLateral(
  pts: readonly AutoMovieVector2Tuple[],
  label: string,
): void {
  for (let i: number = 1; i < pts.length; ++i) {
    if (!(pts[i]![0] > pts[i - 1]![0]))
      throw new Error(
        `eyelid ${label} arch lateral coordinates must strictly increase`,
      );
  }
}
