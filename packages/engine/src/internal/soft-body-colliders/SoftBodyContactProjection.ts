/**
 * Move one particle out of every collider in place; return the contact count
 * raised once for each collider that moved it.
 */
export type SoftBodyContactProjection = (
  predicted: Float64Array<ArrayBufferLike>,
  particle: number,
  contacts: number,
) => number;
