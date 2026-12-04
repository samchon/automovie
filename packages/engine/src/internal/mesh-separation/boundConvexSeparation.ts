import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import {
  solveClosestSegmentParameters,
} from "../../math/internal/solveClosestSegmentParameters";
import { boundProjectionSeparation } from "./boundProjectionSeparation";

/**
 * Bound convex-hull separation in metres.
 *
 * A zero bound leaves separation unresolved. A finite target allows early return;
 * the default examines every candidate. The optional callback charges work.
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

/** Scale a direction without forming a potentially overflowing reciprocal. */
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

/** Enumerate vertex pairs in nested-loop order, including the sole point of a singleton. */
function vertexPairs(count: number): [number, number][] {
  if (count === 1) return [[0, 0]];
  const pairs: [number, number][] = [];
  for (let i: number = 0; i < count - 1; i++)
    for (let j: number = i + 1; j < count; j++) pairs.push([i, j]);
  return pairs;
}
