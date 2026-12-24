import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * List the coordinates that can no longer move when some others are locked, with these.
 *
 * A follower stands with its leader, and a leader with its follower unless the follower stays the
 * same while the leader moves there. Of a sum with one value the last open coordinate stands. What
 * is found locks others in turn.
 *
 * @param values Values of all coordinates at which they are locked.
 */
export function tiedToLocked(rig: Pick<IAutoMovieResolvedRig, "couplings">, locked: Iterable<number>, values: ArrayLike<number>): ReadonlySet<number> {
  const all: Set<number> = new Set(locked);
  for (let size: number = -1; size < all.size; ) {
    size = all.size;
    for (const coupling of rig.couplings) for (const one of tiedBy(coupling, all, values)) all.add(one);
  }
  return all;
}

// @todo Ask `leadersOf` and `followerOf` here once they stand in the geometry of rigs, so that a rod
// and a swing need no case of their own. A closed loop is left to the solve, which keeps it closed.
function tiedBy(coupling: IAutoMovieResolvedRig.ICoupling, locked: ReadonlySet<number>, values: ArrayLike<number>): readonly number[] {
  if (coupling.type === "table") {
    const { leader, follower, rows } = coupling;
    if (locked.has(leader)) return [follower];
    return locked.has(follower) && !isFlatAt(rows, values[leader]!) ? [leader] : [];
  }
  if (coupling.type !== "sum" || coupling.least !== coupling.most) return [];
  const open: readonly number[] = Array.from(coupling.coordinates).filter((one, slot) => coupling.factors[slot] !== 0 && !locked.has(one));
  return open.length === 1 ? open : [];
}

/** Whether the follower of a table stays the same on one side of a value at least. */
function isFlatAt(rows: Float64Array, value: number): boolean {
  const last: number = rows.length / 2 - 1;
  // Beyond both ends a table goes on as its outer rows lead.
  if (last === 0) return true;
  for (let row: number = 0; row < last; ++row) {
    const isInside: boolean = (row === 0 || rows[2 * row]! <= value) && (row === last - 1 || value <= rows[2 * row + 2]!);
    if (isInside && rows[2 * row + 1] === rows[2 * row + 3]) return true;
  }
  return false;
}
