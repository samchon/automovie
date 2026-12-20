import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieLoftRelief } from "@automovie/interface";

/**
 * Evaluate a uniform cubic B-spline relief height at `(station, phase)` using
 * the exact Cox–de Boor uniform cubic weights and boundary support of
 * `@automovie/core`.
 *
 * Basis: `Derived` (exact uniform cubic B-spline tensor evaluation).
 */
export function sampleHumanAuricleRelief(
  relief: IAutoMovieLoftRelief,
  station: number,
  phase: number,
): number {
  const s0: number = relief.stations.start;
  const s1: number = relief.stations.end;
  if (station <= s0 || station >= s1) return 0;
  const span: number = relief.phases.end - relief.phases.start;
  if (!(span > 0)) return 0;
  const turn: number = 2 * Math.PI;
  const offset: number =
    (((phase - relief.phases.start) % turn) + turn) % turn;
  if (offset >= span) return 0;
  const u: number = ((station - s0) / (s1 - s0)) * (relief.rows - 3);
  const v: number = (offset / span) * (relief.columns - 3);
  const [iu, wu]: [number, readonly number[]] = cubicBasis(u, relief.rows);
  const [iv, wv]: [number, readonly number[]] = cubicBasis(v, relief.columns);
  let sum: number = 0;
  for (let a: number = 0; a < 4; ++a) {
    for (let b: number = 0; b < 4; ++b) {
      sum +=
        wu[a]! *
        wv[b]! *
        relief.heights[(iu + a) * relief.columns + (iv + b)]!;
    }
  }
  return sum;
}

function cubicBasis(x: number, count: number): [number, number[]] {
  const i: number = Math.min(count - 4, Math.max(0, Math.floor(x)));
  const f: number = x - i;
  return [
    i,
    [
      AutoMovieGeometryMath.pow(1 - f, 3) / 6,
      (3 * AutoMovieGeometryMath.pow(f, 3) - 6 * f ** 2 + 4) / 6,
      (-3 * AutoMovieGeometryMath.pow(f, 3) + 3 * f ** 2 + 3 * f + 1) / 6,
      AutoMovieGeometryMath.pow(f, 3) / 6,
    ],
  ];
}
