import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * How many standard deviations over the mean a share `p` of a normal population ends,
 * by Newton's method on its distribution. From the mean every step stays before the
 * root, so the steps cannot leave it.
 */
export function normalQuantile(p: number): number {
  if (!(0 < p && p < 1)) {
    throw new RangeError(
      `normalQuantile: probability share must lie in (0, 1); got ${String(p)}.`,
    );
  }
  let z: number = 0;
  for (let i: number = 0; i < 32; ++i) z -= (distribution(z) - p) / density(z);
  return z;
}

function density(z: number): number {
  return AutoMovieGeometryMath.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
}

/** One half and the density times z + z^3 / 3 + z^5 / (3 * 5) + ... */
function distribution(z: number): number {
  let term: number = z;
  let sum: number = z;
  for (
    let n: number = 3;
    Math.abs(term) > Number.EPSILON * Math.abs(sum);
    n += 2
  ) {
    term *= (z * z) / n;
    sum += term;
  }
  return 0.5 + sum * density(z);
}
