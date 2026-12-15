import type { AutoMovieHumanNativeScaleCentre } from "../../../generation/body/surface/AutoMovieHumanNativeScaleCentre";

/**
 * The jet of `c + a (f - c)` from the jets of the ratio `a`, the coordinate `f` and the centre `c` at one station.
 */
export function humanNativeScaleCentreApply(a: IJet, f: IJet, c: IJet): IJet {
  if (a[0] === 1 && a[1] === 0 && a[2] === 0) return f;
  const d: IJet = [f[0] - c[0], f[1] - c[1], f[2] - c[2]];
  return [
    c[0] + a[0] * d[0],
    c[1] + a[1] * d[0] + a[0] * d[1],
    c[2] + a[2] * d[0] + 2 * a[1] * d[1] + a[0] * d[2],
  ];
}

type IJet = AutoMovieHumanNativeScaleCentre.IJet;
