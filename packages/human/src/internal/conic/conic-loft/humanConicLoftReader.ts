import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

/**
 * The family's field vector at one station.
 *
 * All fields of a conic-loft family share the identical knot vector
 * `family.knots`, so the tridiagonal Thomas factorization (`diagonal`, `upper`,
 * `multipliers`) is computed once for all fields and `locateSpan` runs once
 * per station read instead of once per field. Arithmetic order matches
 * `AutoMovieGeometryNaturalSpline.create` and `evaluate` bit-for-bit.
 */
export function humanConicLoftReader(
  family: Pick<IAutoMovieHumanConicLoft.IFamily, "knots" | "values">,
): (s: number) => number[] {
  const knots: readonly number[] = family.knots;
  const values: readonly (readonly number[])[] = family.values;
  const fieldCount: number = values.length;
  if (fieldCount === 0) return (): number[] => [];

  const n: number = knots.length;
  if (n < 2) {
    const splines: IAutoMovieNaturalCubicSpline[] = values.map(
      (field: readonly number[]): IAutoMovieNaturalCubicSpline =>
        AutoMovieGeometryNaturalSpline.create(knots, field),
    );
    return (s: number): number[] =>
      splines.map((spline: IAutoMovieNaturalCubicSpline): number =>
        AutoMovieGeometryNaturalSpline.evaluate(spline, s),
      );
  }

  const steps: Float64Array = new Float64Array(n - 1);
  for (let i: number = 0; i + 1 < n; ++i) steps[i] = knots[i + 1]! - knots[i]!;

  const diagonal: Float64Array = new Float64Array(n);
  const upper: Float64Array = new Float64Array(n);
  const multipliers: Float64Array = new Float64Array(n);
  diagonal.fill(1);
  for (let i: number = 1; i + 1 < n; ++i) {
    const h0: number = steps[i - 1]!;
    const h1: number = steps[i]!;
    const m: number = h0 / diagonal[i - 1]!;
    diagonal[i] = 2 * (h0 + h1) - m * upper[i - 1]!;
    upper[i] = h1;
    multipliers[i] = m;
  }

  const right: Float64Array = new Float64Array(n);
  const curvatures: Float64Array = new Float64Array(fieldCount * n);
  for (let f: number = 0; f < fieldCount; ++f) {
    const ys: readonly number[] = values[f]!;
    right[0] = 0;
    for (let i: number = 1; i + 1 < n; ++i) {
      const h0: number = steps[i - 1]!;
      const h1: number = steps[i]!;
      right[i] =
        6 * ((ys[i + 1]! - ys[i]!) / h1 - (ys[i]! - ys[i - 1]!) / h0) -
        multipliers[i]! * right[i - 1]!;
    }
    const rowOffset: number = f * n;
    for (let i: number = n - 2; i >= 1; --i) {
      curvatures[rowOffset + i] =
        (right[i]! - upper[i]! * curvatures[rowOffset + i + 1]!) /
        diagonal[i]!;
    }
  }

  const lastSpan: number = n - 2;
  return (s: number): number[] => {
    let lo: number = 0;
    let hi: number = lastSpan;
    while (lo < hi) {
      const middle: number = lo + Math.floor((hi - lo) / 2);
      if (s < knots[middle + 1]!) hi = middle;
      else lo = middle + 1;
    }
    const k: number = lo;
    const h: number = steps[k]!;
    const t: number = s - knots[k]!;
    const out: number[] = new Array<number>(fieldCount);

    if (t === h) {
      for (let f: number = 0; f < fieldCount; ++f) out[f] = values[f]![k + 1]!;
      return out;
    }
    if (t < 0) {
      for (let f: number = 0; f < fieldCount; ++f) {
        const ys: readonly number[] = values[f]!;
        const y0: number = ys[k]!;
        const y1: number = ys[k + 1]!;
        const rowOffset: number = f * n;
        const c0: number = curvatures[rowOffset + k]!;
        const c1: number = curvatures[rowOffset + k + 1]!;
        const slope: number = (y1 - y0) / h - (h * (2 * c0 + c1)) / 6;
        out[f] = y0 + t * slope;
      }
      return out;
    }
    if (t > h) {
      const excess: number = t - h;
      for (let f: number = 0; f < fieldCount; ++f) {
        const ys: readonly number[] = values[f]!;
        const y0: number = ys[k]!;
        const y1: number = ys[k + 1]!;
        const rowOffset: number = f * n;
        const c0: number = curvatures[rowOffset + k]!;
        const c1: number = curvatures[rowOffset + k + 1]!;
        const slope: number = (y1 - y0) / h - (h * (2 * c0 + c1)) / 6;
        const end: number = slope + h * c0 + (h * (c1 - c0)) / 2;
        out[f] = y1 + excess * end;
      }
      return out;
    }

    const sixH: number = 6 * h;
    for (let f: number = 0; f < fieldCount; ++f) {
      const ys: readonly number[] = values[f]!;
      const y0: number = ys[k]!;
      const y1: number = ys[k + 1]!;
      const rowOffset: number = f * n;
      const c0: number = curvatures[rowOffset + k]!;
      const c1: number = curvatures[rowOffset + k + 1]!;
      const slope: number = (y1 - y0) / h - (h * (2 * c0 + c1)) / 6;
      out[f] = y0 + t * (slope + t * (c0 / 2 + (t * (c1 - c0)) / sixH));
    }
    return out;
  };
}
