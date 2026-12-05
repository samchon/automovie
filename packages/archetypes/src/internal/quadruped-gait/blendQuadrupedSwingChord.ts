/**
 * One coordinate of a swing: the ground path's and the body path's, blended
 * by `weight`.
 * Parameter ground: The ground path's coordinate.
 * Parameter body: The body path's coordinate.
 * Parameter share: The body path's previously computed weight.
 * Returns: The blended coordinate.
 */
export function blendQuadrupedSwingChord(ground: number, body: number, share: number): number {
  return ground + (body - ground) * share;
}
