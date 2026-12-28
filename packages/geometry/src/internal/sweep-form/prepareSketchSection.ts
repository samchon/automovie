import type { IAutoMovieSweepSectionSketch } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { GAUSS_LEGENDRE_FIVE } from "./GAUSS_LEGENDRE_FIVE";

/**
 * Admit a mixed-degree 2D sketch section and precompute its arc-length table.
 *
 * Segment points are finite; conic weights are positive; consecutive endpoints
 * close within the distance a mesh of the section's size welds;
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
  const closure: number = weldDistance(
    section.segments.reduce(
      (
        reach: number,
        segment: IAutoMovieSweepSectionSketch.ISegment,
      ): number => {
        const end = endOf(segment);
        return Math.max(
          reach,
          Math.abs(segment.p0.x),
          Math.abs(segment.p0.y),
          Math.abs(end.x),
          Math.abs(end.y),
        );
      },
      0,
    ),
  );
  const lengths: number[] = new Array<number>(count);
  section.segments.forEach(
    (segment: IAutoMovieSweepSectionSketch.ISegment, i: number): void => {
      const end: IAutoMovieSweepSectionSketch.IPoint = endOf(segment);
      const conicWeight: number = segment.kind === "conic" ? segment.weight : 1;
      if (segment.kind === "conic" && conicWeight <= 0)
        throw new Error(
          `sketch section segment ${i} conic weight must be positive`,
        );
      const sharpness: number = segment.startSharpness ?? 0;
      if (sharpness !== Infinity && (sharpness < 0 || sharpness > 10))
        throw new Error(
          `sketch section segment ${i} sharpness must lie from 0 to 10 or Infinity`,
        );
      let length: number = 0;
      for (const [node, weight] of GAUSS_LEGENDRE_FIVE) {
        const derivative = derivativeOf(segment, node, conicWeight);
        length += weight * hypotBinary64(derivative.x, derivative.y);
      }
      // Own quadrature length can overflow binary64 on huge control polygons.
      if (length <= 0 || length === Infinity)
        throw new Error(
          `sketch section segment ${i} must have positive representable length`,
        );
      lengths[i] = length;
      const next: IAutoMovieSweepSectionSketch.ISegment =
        section.segments[(i + 1) % count]!;
      if (hypotBinary64(end.x - next.p0.x, end.y - next.p0.y) > closure)
        throw new Error(
          `sketch section segment ${i} end does not close onto segment ${(i + 1) % count}`,
        );
    },
  );
  const length: number = lengths.reduce(
    (sum: number, value: number): number => sum + value,
    0,
  );
  // Own total length sum can overflow binary64.
  if (length <= 0 || length === Infinity)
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
  function locate(v: number): readonly [index: number, local: number] {
    const at: number = positiveModulo(v, 1);
    let low: number = 0;
    let high: number = count;
    while (high - low > 1) {
      const mid: number = (low + high) >> 1;
      if (starts[mid]! <= at) low = mid;
      else high = mid;
    }
    const index: number = low < count ? low : count - 1;
    const span: number = starts[index + 1]! - starts[index]!;
    const local: number =
      span > 0 ? Math.min(1, Math.max(0, (at - starts[index]!) / span)) : 0;
    return [index, local];
  }
  function point(v: number): IAutoMovieSweepSectionSketch.IPoint {
    const [index, local] = locate(v);
    return pointOf(section.segments[index]!, local);
  }
  function sample(v: number): IAutoMovieSweepSectionSketch.ISample {
    const [index, local] = locate(v);
    const segment: IAutoMovieSweepSectionSketch.ISegment =
      section.segments[index]!;
    const chain: number =
      section.parameterization === "segment" ? count : total / lengths[index]!;
    if (segment.kind === "conic") {
      const w: number = segment.weight;
      const r: number = 1 - local;
      const a: number = r * r;
      const b: number = 2 * r * local * w;
      const c: number = local * local;
      const denominator: number = a + b + c;
      const px: number =
        (a * segment.p0.x + b * segment.p1.x + c * segment.p2.x) / denominator;
      const py: number =
        (a * segment.p0.y + b * segment.p1.y + c * segment.p2.y) / denominator;
      const wPrime: number = 2 * w * (1 - 2 * local);
      const nx: number =
        -2 * r * segment.p0.x + wPrime * segment.p1.x + 2 * local * segment.p2.x;
      const ny: number =
        -2 * r * segment.p0.y + wPrime * segment.p1.y + 2 * local * segment.p2.y;
      const dw: number = -2 * r + wPrime + 2 * local;
      return {
        x: px,
        y: py,
        dx: ((nx - px * dw) / denominator) * chain,
        dy: ((ny - py * dw) / denominator) * chain,
        sharpness: segment.startSharpness ?? 0,
      };
    }
    const pt: IAutoMovieSweepSectionSketch.IPoint = pointOf(segment, local);
    const derivative = derivativeOf(segment, local, 1);
    return {
      x: pt.x,
      y: pt.y,
      dx: derivative.x * chain,
      dy: derivative.y * chain,
      sharpness: segment.startSharpness ?? 0,
    };
  }
  return {
    segments: count,
    length,
    point,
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

interface IPreparedSketchSection {
  readonly segments: number;
  readonly length: number;
  point(v: number): IAutoMovieSweepSectionSketch.IPoint;
  sample(v: number): IAutoMovieSweepSectionSketch.ISample;
  knots(): readonly { readonly v: number; readonly sharpness: number }[];
}

function endOf(
  segment: IAutoMovieSweepSectionSketch.ISegment,
): IAutoMovieSweepSectionSketch.IPoint {
  return segment.kind === "line"
    ? segment.p1
    : segment.kind === "conic"
      ? segment.p2
      : segment.p3;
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
  conicWeight: number,
): IAutoMovieSweepSectionSketch.IPoint {
  if (segment.kind === "line")
    return {
      x: segment.p1.x - segment.p0.x,
      y: segment.p1.y - segment.p0.y,
    };
  if (segment.kind === "conic") {
    const r: number = 1 - t;
    const a: number = r * r;
    const b: number = 2 * r * t * conicWeight;
    const c: number = t * t;
    const denominator: number = a + b + c;
    const px: number =
      (a * segment.p0.x + b * segment.p1.x + c * segment.p2.x) / denominator;
    const py: number =
      (a * segment.p0.y + b * segment.p1.y + c * segment.p2.y) / denominator;
    const wPrime: number = 2 * conicWeight * (1 - 2 * t);
    const nx: number =
      -2 * r * segment.p0.x + wPrime * segment.p1.x + 2 * t * segment.p2.x;
    const ny: number =
      -2 * r * segment.p0.y + wPrime * segment.p1.y + 2 * t * segment.p2.y;
    const dx: number = -2 * r + wPrime + 2 * t;
    return {
      x: (nx - px * dx) / denominator,
      y: (ny - py * dx) / denominator,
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
