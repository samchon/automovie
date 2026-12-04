import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMovieProjectionIntervals,
  IAutoMovieTriangleAttachmentContactBound,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { solveClosestSegmentParameters } from "../../math/internal/solveClosestSegmentParameters";
import {
  boundProjectionSeparation,
  measureProjectionIntervals,
} from "./meshSeparationProjections";

/**
 * Prove a lower bound on the separation of two represented convex hulls in
 * metres.
 *
 * Supply nonempty finite XYZ vertex runs in one frame. Degenerate hulls may
 * be points or segments. Candidate axes come from face normals, the first
 * vertex displacement and closest segment witnesses. A zero bound leaves
 * separation unresolved. A nonnegative sufficient bound allows an early
 * return, while its default of infinity examines every candidate. The
 * optional spend callback accounts for attempted triples, projections and
 * pair calculations.
 */
export function boundConvexSeparation(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
  sufficient: number = Infinity,
  spend?: () => void,
): number {
  if (a.length < 1 || b.length < 1 || sufficient < 0)
    throw new Error(
      "Convex separation requires nonempty vertex runs and a nonnegative target.",
    );
  let best: number = 0;
  function offer(raw: IAutoMovieVector3): boolean {
    spend?.();
    best = Math.max(best, boundProjectionSeparation(a, b, raw));
    return best >= sufficient;
  }
  // Cross products only propose stored directions; their rounding is never a
  // bound on geometry. Scaling their operands prevents gratuitous overflow.
  // Resident queries pass their triangle as b; its one face normal is the
  // inexpensive direction most likely to prove a nearby exterior patch.
  for (const vertices of [b, a])
    for (let i: number = 0; i < vertices.length - 2; i++)
      for (let j: number = i + 1; j < vertices.length - 1; j++)
        for (let k: number = j + 1; k < vertices.length; k++) {
          spend?.();
          const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            vertices[j]!,
            vertices[i]!,
          );
          const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            vertices[k]!,
            vertices[i]!,
          );
          const scale: number = Math.max(
            Math.abs(u.x),
            Math.abs(u.y),
            Math.abs(u.z),
            Math.abs(v.x),
            Math.abs(v.y),
            Math.abs(v.z),
          );
          // Face differences of finite vertices can overflow binary64.
          if (AutoMovieEngineMath.overflowsBinary64(scale))
            throw new Error("Convex separation face differences overflow.");
          if (
            scale > 0 &&
            offer(
              AutoMovieEngineVector3.cross(
                divideVector(u, scale),
                divideVector(v, scale),
              ),
            )
          )
            return best;
        }
  if (offer(AutoMovieEngineVector3.subtract(a[0]!, b[0]!))) return best;
  const aPairs: [number, number][] = vertexPairs(a.length);
  const bPairs: [number, number][] = vertexPairs(b.length);
  // A supplied spend callback may change what is read next. In that case
  // read both spans after charging each pair, as the unprepared query did.
  const resident: solveClosestSegmentParameters.IPreparedClosestSegment[] | undefined =
    spend === undefined && sufficient === Infinity && aPairs.length > 1
      ? bPairs.map(([r, s]) =>
          solveClosestSegmentParameters.prepareClosestSegment(b[r]!, b[s]!),
        )
      : undefined;
  for (const [p, q] of aPairs) {
    const first: solveClosestSegmentParameters.IPreparedClosestSegment | undefined =
      spend === undefined && bPairs.length > 1
        ? solveClosestSegmentParameters.prepareClosestSegment(a[p]!, a[q]!)
        : undefined;
    for (let j: number = 0; j < bPairs.length; ++j) {
      const [r, s] = bPairs[j]!;
      spend?.();
      const hit: IAutoMovieClosestSegmentPoints = solveClosestSegmentParameters.closestPreparedSegmentPoints(
        first ?? solveClosestSegmentParameters.prepareClosestSegment(a[p]!, a[q]!),
        resident?.[j] ?? solveClosestSegmentParameters.prepareClosestSegment(b[r]!, b[s]!),
      );
      if (offer(AutoMovieEngineVector3.subtract(hit.pointA, hit.pointB)))
        return best;
    }
  }
  return best;
}

/**
 * Bound how far one support triangle can contact an anchored fan.
 *
 * The fan lists its registered root first, then the two row corners. Supply
 * both triangles in the same finite metre frame. A positive outward slab gap
 * for both corners permits a conservative metre cap around the root.
 * Collapsed support or a nonpositive corner gap leaves the proof false. The
 * returned slab quantities apply to that support triangle. Malformed triangle
 * records or unrepresentable slab arithmetic raise errors.
 */
export function boundTriangleAttachmentContact(
  fan: readonly IAutoMovieVector3[],
  support: readonly IAutoMovieVector3[],
): IAutoMovieTriangleAttachmentContactBound {
  const vertices: IAutoMovieVector3[] = [...support, ...fan];
  if (
    fan.length !== 3 ||
    support.length !== 3 ||
    !vertices.every(
      (p: IAutoMovieVector3 | undefined | null): boolean =>
        p !== undefined && p !== null,
    )
  )
    throw new Error(
      "Attachment contact needs complete fan and support triangles.",
    );
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    support[1]!,
    support[0]!,
  );
  const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    support[2]!,
    support[0]!,
  );
  const scale: number = Math.max(
    Math.abs(u.x),
    Math.abs(u.y),
    Math.abs(u.z),
    Math.abs(v.x),
    Math.abs(v.y),
    Math.abs(v.z),
  );
  // A support difference of finite corners can overflow binary64.
  if (AutoMovieEngineMath.overflowsBinary64(scale))
    throw new Error("Attachment support differences must remain finite.");
  if (scale === 0)
    return { proved: false, cap: 0, cornerGap: 0, rootDeficit: 0 };
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    { x: u.x / scale, y: u.y / scale, z: u.z / scale },
    { x: v.x / scale, y: v.y / scale, z: v.z / scale },
  );
  const measured: IAutoMovieProjectionIntervals = measureProjectionIntervals(
    vertices,
    direction,
    support[0],
  );
  if (measured.normUpper === 0)
    return { proved: false, cap: 0, cornerGap: 0, rootDeficit: 0 };
  // Intervals follow `vertices`: three support corners, the root, two corners.
  const slab: [number, number][] = measured.intervals;
  const top: number = Math.max(slab[0]![1], slab[1]![1], slab[2]![1]);
  const deficit: number = Math.max(
    0,
    AutoMovieEngineMath.adjacentFloat64(top - slab[3]![0], true),
  );
  const gap: number = AutoMovieEngineMath.adjacentFloat64(
    Math.min(slab[4]![0], slab[5]![0]) - top,
    false,
  );
  if (gap <= 0)
    return { proved: false, cap: 0, cornerGap: gap, rootDeficit: deficit };
  const fraction: number = Math.min(
    1,
    AutoMovieEngineMath.adjacentFloat64(
      deficit / AutoMovieEngineMath.adjacentFloat64(deficit + gap, false),
      true,
    ),
  );
  let length: number = 0;
  for (const corner of [fan[1]!, fan[2]!]) {
    let l1: number = 0;
    for (const axis of ["x", "y", "z"] as const) {
      const difference: number = corner[axis] - fan[0]![axis];
      l1 = AutoMovieEngineMath.adjacentFloat64(
        l1 +
          Math.max(
            Math.abs(AutoMovieEngineMath.adjacentFloat64(difference, false)),
            Math.abs(AutoMovieEngineMath.adjacentFloat64(difference, true)),
          ),
        true,
      );
    }
    length = Math.max(length, l1);
  }
  return {
    proved: true,
    cap: AutoMovieEngineMath.adjacentFloat64(length * fraction, true),
    cornerGap: gap,
    rootDeficit: deficit,
  };
}

/*
 * A vector divided componentwise by a positive scalar.
 */
function divideVector(
  vector: IAutoMovieVector3,
  scale: number,
): IAutoMovieVector3 {
  return {
    x: vector.x / scale,
    y: vector.y / scale,
    z: vector.z / scale,
  };
}

/*
 * Every vertex pair `(i, j)` with `i < j` of a run of `count` vertices, in
 * nested-loop order; a one-vertex run is its own zero-length pair `(0, 0)`.
 */
function vertexPairs(count: number): [number, number][] {
  if (count === 1) return [[0, 0]];
  const pairs: [number, number][] = [];
  for (let i: number = 0; i < count - 1; i++)
    for (let j: number = i + 1; j < count; j++) pairs.push([i, j]);
  return pairs;
}
