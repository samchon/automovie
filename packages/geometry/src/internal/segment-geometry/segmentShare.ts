import { clampUnitInterval } from "../scalar-arithmetic/scalarArithmetic/clampUnitInterval";

/**
 * The clamped share along a segment of a point's projection onto it, zero at
 * the start and one at the end (Ericson 2005, section 5.1.2,
 * `ClosestPtPointSegment`).
 *
 * Takes the two products, so a caller keeps its own storage, dimension and
 * metric and no vector is made. A segment of no length is read as its start.
 *
 * @param along The point's offset from the start dotted with the span.
 * @param squared The span's squared length in the same metric.
 */
export function segmentShare(along: number, squared: number): number {
  return squared > 0 ? clampUnitInterval(along / squared) : 0;
}
