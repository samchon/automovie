import type { IAutoMovieSweepSectionSketch } from "@automovie/interface";

import { AutoMovieGeometryMeshWeldGrid } from "../../constants/AutoMovieGeometryMeshWeldGrid";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { GAUSS_LEGENDRE_FIVE } from "../surface-rig/GAUSS_LEGENDRE_FIVE";

interface IPreparedSketchSection {
  readonly segments: number;
  readonly length: number;
  sample(v: number): IAutoMovieSweepSectionSketch.ISample;
  knots(): readonly { readonly v: number; readonly sharpness: number }[];
}

/**
 * Admit a mixed-degree 2D sketch section and precompute its arc-length table.
 *
 * Segment points are finite; conic weights are positive; consecutive endpoints
 * close within one shared mesh weld cell (`1 / AutoMovieGeometryMeshWeldGrid`);
 * every segment has positive finite length; and their total length is positive
 * and finite. Arc lengths use five-point Gauss-Legendre quadrature of the exact
 * analytic derivative (`GAUSS_LEGENDRE_FIVE`, exact to polynomial degree
 * nine). Rational quadratic evaluation and its quotient derivative follow
 * Piegl and Tiller, *The NURBS Book* (1997) Ch. 1.4.
 */
export function prepareSketchSection(
  section: IAutoMovieSweepSectionSketch,
): IPreparedSketchSection {
  if (section.segments.length === 0)
    throw new Error("sketch section needs at least one segment");
  const count: number = section.segments.length;
  const closure: number = 1 / AutoMovieGeometryMeshWeldGrid;
  const lengths: number[] = new Array<number>(count);
  section.segments.forEach(
    (segment: IAutoMovieSweepSectionSketch.ISegment, i: number): void => {
      const start: IAutoMovieSweepSectionSketch.IPoint = segment.p0;
      const end: IAutoMovieSweepSectionSketch.IPoint =
        segment.kind === "line"
          ? segment.p1
          : segment.kind === "conic"
            ? segment.p2
            : segment.p3;
      const points: Array<
        readonly [string, IAutoMovieSweepSectionSketch.IPoint]
      > = [
        ["start", start],
        ["end", end],
      ];
      if (segment.kind === "conic") points.push(["control", segment.p1]);
      if (segment.kind === "cubic") {
        points.push(["first control", segment.p1]);
        points.push(["second control", segment.p2]);
      }
      for (const [label, point] of points)
        if (!Number.isFinite(point.x) || !Number.isFinite(point.y))
          throw new Error(
            `sketch section segment ${i} ${label} point must be finite`,
          );
      if (
        segment.kind === "conic" &&
        !(Number.isFinite(segment.weight) && segment.weight > 0)
      )
        throw new Error(
          `sketch section segment ${i} conic weight must be positive and finite`,
        );
      const sharpness: number = segment.startSharpness ?? 0;
      if (
        !(
          sharpness === Infinity ||
          (Number.isFinite(sharpness) && sharpness >= 0 && sharpness <= 10)
        )
      )
        throw new Error(
          `sketch section segment ${i} sharpness must lie from 0 to 10 or Infinity`,
        );
      let length: number = 0;
      for (const [node, weight] of GAUSS_LEGENDRE_FIVE) {
        const derivative = derivativeOf(segment, node);
        length += weight * Math.hypot(derivative.x, derivative.y);
      }
      if (!(length > 0) || !Number.isFinite(length))
        throw new Error(
          `sketch section segment ${i} must have positive finite length`,
        );
      lengths[i] = length;
      const next: IAutoMovieSweepSectionSketch.ISegment =
        section.segments[(i + 1) % count]!;
      if (Math.hypot(end.x - next.p0.x, end.y - next.p0.y) > closure)
        throw new Error(
          `sketch section segment ${i} end does not close onto segment ${(i + 1) % count}`,
        );
    },
  );
  const length: number = lengths.reduce(
    (sum: number, value: number): number => sum + value,
    0,
  );
  if (!(length > 0) || !Number.isFinite(length))
    throw new Error("sketch section total length must be positive and finite");
  const total: number =
    section.parameterization === "segment" ? count : length;
  const starts: number[] = [0];
  if (section.parameterization === "segment")
    for (let i: number = 1; i <= count; ++i) starts.push(i / count);
  else {
    for (const length of lengths) starts.push(starts.at(-1)! + length / total);
    starts[count] = 1;
  }
  function sample(v: number): IAutoMovieSweepSectionSketch.ISample {
    if (!Number.isFinite(v))
      throw new Error("sketch section sample parameter must be finite");
    const at: number = positiveModulo(v, 1);
    let index: number = count - 1;
    for (let i: number = 0; i < count; ++i)
      if (at < starts[i + 1]! || i === count - 1) {
        index = i;
        break;
      }
    const span: number = starts[index + 1]! - starts[index]!;
    const local: number =
      span > 0 ? Math.min(1, Math.max(0, (at - starts[index]!) / span)) : 0;
    const segment: IAutoMovieSweepSectionSketch.ISegment =
      section.segments[index]!;
    const point: IAutoMovieSweepSectionSketch.IPoint = pointOf(segment, local);
    const derivative = derivativeOf(segment, local);
    const chain: number =
      section.parameterization === "segment" ? count : total / lengths[index]!;
    return {
      x: point.x,
      y: point.y,
      dx: derivative.x * chain,
      dy: derivative.y * chain,
      sharpness: segment.startSharpness ?? 0,
    };
  }
  return {
    segments: count,
    length,
    sample,
    knots: (): readonly {
      readonly v: number;
      readonly sharpness: number;
    }[] =>
      section.segments.map(
        (
          segment: IAutoMovieSweepSectionSketch.ISegment,
          i: number,
        ): { readonly v: number; readonly sharpness: number } => ({
          v: starts[i]!,
          sharpness: segment.startSharpness ?? 0,
        }),
      ),
  };
}

function pointOf(
  segment: IAutoMovieSweepSectionSketch.ISegment,
  t: number,
): IAutoMovieSweepSectionSketch.IPoint {
  if (segment.kind === "line")
    return {
      x: segment.p0.x + (segment.p1.x - segment.p0.x) * t,
      y: segment.p0.y + (segment.p1.y - segment.p0.y) * t,
    };
  if (segment.kind === "conic") {
    const r: number = 1 - t;
    const a: number = r * r;
    const b: number = 2 * r * t * segment.weight;
    const c: number = t * t;
    const denominator: number = a + b + c;
    return {
      x:
        (a * segment.p0.x + b * segment.p1.x + c * segment.p2.x) /
        denominator,
      y:
        (a * segment.p0.y + b * segment.p1.y + c * segment.p2.y) /
        denominator,
    };
  }
  const r: number = 1 - t;
  const a: number = r * r * r;
  const b: number = 3 * r * r * t;
  const c: number = 3 * r * t * t;
  const d: number = t * t * t;
  return {
    x:
      a * segment.p0.x +
      b * segment.p1.x +
      c * segment.p2.x +
      d * segment.p3.x,
    y:
      a * segment.p0.y +
      b * segment.p1.y +
      c * segment.p2.y +
      d * segment.p3.y,
  };
}

function derivativeOf(
  segment: IAutoMovieSweepSectionSketch.ISegment,
  t: number,
): IAutoMovieSweepSectionSketch.IPoint {
  if (segment.kind === "line")
    return {
      x: segment.p1.x - segment.p0.x,
      y: segment.p1.y - segment.p0.y,
    };
  if (segment.kind === "conic") {
    const r: number = 1 - t;
    const a: number = r * r;
    const b: number = 2 * r * t * segment.weight;
    const c: number = t * t;
    const denominator: number = a + b + c;
    const nx: number =
      -2 * r * segment.p0.x +
      2 * segment.weight * (1 - 2 * t) * segment.p1.x +
      2 * t * segment.p2.x;
    const ny: number =
      -2 * r * segment.p0.y +
      2 * segment.weight * (1 - 2 * t) * segment.p1.y +
      2 * t * segment.p2.y;
    const dx: number = -2 * r + 2 * segment.weight * (1 - 2 * t) + 2 * t;
    const point: IAutoMovieSweepSectionSketch.IPoint = pointOf(segment, t);
    return {
      x: (nx - point.x * dx) / denominator,
      y: (ny - point.y * dx) / denominator,
    };
  }
  const r: number = 1 - t;
  const a: number = 3 * r * r;
  const b: number = 6 * r * t;
  const c: number = 3 * t * t;
  return {
    x:
      a * (segment.p1.x - segment.p0.x) +
      b * (segment.p2.x - segment.p1.x) +
      c * (segment.p3.x - segment.p2.x),
    y:
      a * (segment.p1.y - segment.p0.y) +
      b * (segment.p2.y - segment.p1.y) +
      c * (segment.p3.y - segment.p2.y),
  };
}
