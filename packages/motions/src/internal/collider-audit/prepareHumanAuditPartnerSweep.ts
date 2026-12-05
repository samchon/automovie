/**
 * Find the boxes that meet at one sample by sort and sweep along x, as FCL's
 * `SSaPCollisionManager::collide` does: sorted by least x, each box meets
 * the later boxes starting before its greatest x whose y and z extents also
 * overlap, bounds included. As in Bullet's `btAxisSweep3Internal::sortMinDown`,
 * the order persists between samples and insertion swaps restore it, so a
 * near-still crowd sorts in about linear time.
 *
 * @param count The number of boxes.
 * @returns The sweep of one sample's boxes, six numbers a box (the least x, y
 *   and z then the greatest), calling `meet` once for each two that meet with
 *   the lesser index first.
 */
export function prepareHumanAuditPartnerSweep(
  count: number,
): (bounds: Float64Array, meet: (one: number, other: number) => void) => void {
  const order: Int32Array = Int32Array.from(
    { length: count },
    (_: unknown, i: number): number => i,
  );
  const active: number[] = [];
  return (
    bounds: Float64Array,
    meet: (one: number, other: number) => void,
  ): void => {
    for (let i: number = 1; i < count; ++i) {
      const p: number = order[i]!;
      const low: number = bounds[p * 6]!;
      let j: number = i - 1;
      for (; j >= 0 && bounds[order[j]! * 6]! > low; --j)
        order[j + 1] = order[j]!;
      order[j + 1] = p;
    }
    active.length = 0;
    for (let i: number = 0; i < count; ++i) {
      const p: number = order[i]!;
      const a: number = p * 6;
      let kept: number = 0;
      for (const q of active) {
        const b: number = q * 6;
        // Sorted by least x, a box ending before this one starts meets no
        // later box either.
        if (bounds[b + 3]! < bounds[a]!) continue;
        active[kept++] = q;
        if (
          bounds[a + 1]! <= bounds[b + 4]! &&
          bounds[b + 1]! <= bounds[a + 4]! &&
          bounds[a + 2]! <= bounds[b + 5]! &&
          bounds[b + 2]! <= bounds[a + 5]!
        )
          meet(Math.min(p, q), Math.max(p, q));
      }
      active.length = kept;
      active.push(p);
    }
  };
}
