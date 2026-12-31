import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieContourLoft64,
} from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";
import { scaleByPowerOfTwo } from "../../binary64/scaleByPowerOfTwo";
import { uniformPredicateShift } from "../../binary64/uniformPredicateShift";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";

/** Points of one loop and the edges of the closed polyline through them. */
interface ILoopPolyline {
  /** Sampled points `[x0, y0, z0, ...]`. */
  readonly points: Float64Array;

  /** Vector from each point to the next `[dx0, dy0, dz0, ...]`. */
  readonly edges: Float64Array;

  /** One over the squared length of each edge, or zero for an edge without length. */
  readonly inverses: Float64Array;
}

/**
 * Prepare the distances between section loops.
 *
 * The distance of two loops is the mean distance of the points of each from the
 * closed polyline through the points of the other, averaged over both. All
 * loops are read once and scaled by one power of two, which changes no order
 * and keeps the squares in range.
 *
 * @param loops Every loop whose distance is read.
 * @param samples Points along each cubic span, at least one.
 * @returns A reader of scaled distances and the difference up to which two of
 *   them cannot be told apart.
 */
export function prepareLoopSeparation64(
  loops: ReadonlySet<IAutoMovieContourLoft64.ISectionLoop>,
  samples: number,
): {
  readonly distance: (
    a: IAutoMovieContourLoft64.ISectionLoop,
    b: IAutoMovieContourLoft64.ISectionLoop,
  ) => number;
  readonly resolution: number;
} {
  const curves: Map<
    IAutoMovieContourLoft64.ISectionLoop,
    readonly AutoMovieCubicBezierControls3[]
  > = new Map();
  let largest: number = 0;
  let most: number = 0;
  for (const loop of loops) {
    const spans: readonly AutoMovieCubicBezierControls3[] = loop.curve.spans;
    curves.set(loop, spans);
    most = Math.max(most, spans.length * samples);
    for (const span of spans)
      for (const [x, y, z] of span)
        largest = Math.max(largest, Math.abs(x), Math.abs(y), Math.abs(z));
  }
  // The largest coordinate comes to lie in [1, 2). Loops at the origin need no scale.
  const shift: number = uniformPredicateShift(largest, largest, 0) ?? 0;
  const polylines: Map<IAutoMovieContourLoft64.ISectionLoop, ILoopPolyline> =
    new Map();
  for (const [loop, spans] of curves)
    polylines.set(loop, sampleLoop(spans, samples, shift));
  return {
    distance: (a, b): number => {
      const first: ILoopPolyline = polylines.get(a)!;
      const second: ILoopPolyline = polylines.get(b)!;
      return (meanDistance(first, second) + meanDistance(second, first)) / 2;
    },
    // In half units of the largest coordinate, points and chord ends leave 52 in a
    // point's distance, the place along the chord 45, and the remaining steps 26. A mean
    // of n such distances adds 3.5 n + 4. Both compared distances can carry all of it.
    resolution:
      2 * roundingBound(132 + 4 * most, scaleByPowerOfTwo(largest, shift)),
  };
}

/** Sample a loop's cubic spans and prepare the edges between the points. */
function sampleLoop(
  spans: readonly AutoMovieCubicBezierControls3[],
  samples: number,
  shift: number,
): ILoopPolyline {
  const length: number = 3 * spans.length * samples;
  const points: Float64Array = new Float64Array(length);
  let out: number = 0;
  for (const span of spans) {
    const p0: AutoMovieVector3Tuple = scaled(span[0]);
    const p1: AutoMovieVector3Tuple = scaled(span[1]);
    const p2: AutoMovieVector3Tuple = scaled(span[2]);
    const p3: AutoMovieVector3Tuple = scaled(span[3]);
    for (let i: number = 0; i < samples; ++i) {
      const t: number = i / samples;
      const s: number = 1 - t;
      const s2: number = s * s;
      const t2: number = t * t;
      const b0: number = s2 * s;
      const b1: number = 3 * s2 * t;
      const b2: number = 3 * s * t2;
      const b3: number = t2 * t;
      points[out++] = b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0];
      points[out++] = b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1];
      points[out++] = b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2];
    }
  }
  const edges: Float64Array = new Float64Array(length);
  const inverses: Float64Array = new Float64Array(length / 3);
  for (let at: number = 0; at < length; at += 3) {
    const next: number = at + 3 === length ? 0 : at + 3;
    const x: number = points[next]! - points[at]!;
    const y: number = points[next + 1]! - points[at + 1]!;
    const z: number = points[next + 2]! - points[at + 2]!;
    edges[at] = x;
    edges[at + 1] = y;
    edges[at + 2] = z;
    const square: number = x * x + y * y + z * z;
    // A shorter edge has no representable inverse. It is below 2^-511 of the
    // largest coordinate, so its first point stands for all of it.
    inverses[at / 3] = square < MINIMUM_NORMAL_BINARY64 ? 0 : 1 / square;
  }
  return { points, edges, inverses };

  function scaled(p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
    return [
      scaleByPowerOfTwo(p[0], shift),
      scaleByPowerOfTwo(p[1], shift),
      scaleByPowerOfTwo(p[2], shift),
    ];
  }
}

/** Mean distance of the points of one loop from the closed polyline of another. */
function meanDistance(from: ILoopPolyline, to: ILoopPolyline): number {
  const { points, edges, inverses }: ILoopPolyline = to;
  let sum: number = 0;
  for (let at: number = 0; at < from.points.length; at += 3) {
    const px: number = from.points[at]!;
    const py: number = from.points[at + 1]!;
    const pz: number = from.points[at + 2]!;
    let nearest: number = Infinity;
    for (let edge: number = 0; edge < points.length; edge += 3) {
      const rx: number = px - points[edge]!;
      const ry: number = py - points[edge + 1]!;
      const rz: number = pz - points[edge + 2]!;
      const ex: number = edges[edge]!;
      const ey: number = edges[edge + 1]!;
      const ez: number = edges[edge + 2]!;
      const t: number = Math.min(
        1,
        Math.max(0, (rx * ex + ry * ey + rz * ez) * inverses[edge / 3]!),
      );
      const x: number = rx - t * ex;
      const y: number = ry - t * ey;
      const z: number = rz - t * ez;
      nearest = Math.min(nearest, x * x + y * y + z * z);
    }
    sum += Math.sqrt(nearest);
  }
  return sum / (from.points.length / 3);
}
