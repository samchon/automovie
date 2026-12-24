/**
 * Bound how far the pieces of a cord lie from its curve.
 *
 * A chord of the length `p` misses a curve of the curvature `κ` by `p² κ / 8`. Where the cord
 * hangs folded, a corner lies within a piece, and the miss is at most half of it.
 *
 * @param curvature Greatest curvature of the curve for each metre, also 0 or infinity.
 * @param piece Length of one piece, metres.
 * @returns The greatest miss, metres.
 */
export function cordError(curvature: number, piece: number): number {
  return Math.min(piece / 2, (piece * piece * curvature) / 8);
}
