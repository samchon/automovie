/**
 * Move one particle out of one collider, in place, given its first coordinate's
 * place.
 */
export type SoftBodyEscape = (
  predicted: Float64Array<ArrayBufferLike>,
  base: number,
) => void;
