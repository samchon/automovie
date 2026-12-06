/**
 * Take the pass's next grid level map from a projector's pool, emptied.
 *
 * Like PositionBasedDynamics `aa62c44f`,
 * `Simulation/NeighborhoodSearchSpatialHashing.cpp` (`neighborhoodSearch`,
 * l.95-112), a reused entry is cleared on its first insertion of the pass.
 * The pool keeps at most the most maps one pass has used, so cells a cord
 * left behind are not retained. `used` is the number already taken this pass.
 */
export function reuseCordGridMap<Value>(
  pool: Map<number, Value>[],
  used: number,
): Map<number, Value> {
  if (used === pool.length) {
    const created: Map<number, Value> = new Map();
    pool.push(created);
    return created;
  }
  const reused: Map<number, Value> = pool[used]!;
  reused.clear();
  return reused;
}
