/**
 * Take the pass's next cell bucket from a projector's pool, emptied.
 *
 * Like PositionBasedDynamics `aa62c44f`,
 * `Simulation/NeighborhoodSearchSpatialHashing.cpp` (`neighborhoodSearch`,
 * l.95-112), a reused bucket is cleared on its first insertion of the pass.
 * `used` is the number already taken this pass.
 */
export function reuseCordGridBucket(pool: number[][], used: number): number[] {
  if (used === pool.length) {
    const created: number[] = [];
    pool.push(created);
    return created;
  }
  const reused: number[] = pool[used]!;
  reused.length = 0;
  return reused;
}
