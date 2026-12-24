/**
 * The longest piece of a cord that misses its curve by no more than a stated distance.
 *
 * It turns the law of `cordError` around: a piece misses by its sagitta `p² κ / 8` and by half
 * of its length at most, so the longer of both answers keeps the distance.
 *
 * @param curvature Greatest curvature of the curve for each metre, also 0 or infinity.
 * @param deviation Greatest miss, metres.
 * @returns Length of the piece, metres. A straight cord sets no bound.
 */
export function cordPiece(curvature: number, deviation: number): number {
  return Math.max(2 * deviation, Math.sqrt((8 * deviation) / curvature));
}
