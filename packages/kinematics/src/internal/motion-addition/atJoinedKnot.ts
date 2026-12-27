import { NEAREST } from "./NEAREST";

/**
 * Has this source knot been consumed at the start of a joined piece?
 *
 * A slightly later knot can have joined its start by rounding. Two stated
 * seconds stay separate even one bit apart, so the next joined knot always
 * belongs to the next piece. Taking the midpoint would lose that distinction.
 */
export function atJoinedKnot(
  knot: number,
  start: number,
  end: number,
): boolean {
  return knot <= start || (knot < end && knot - start <= NEAREST);
}
