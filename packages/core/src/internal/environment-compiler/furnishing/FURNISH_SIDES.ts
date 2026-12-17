/**
 * Quarter turns about `+Y` that take a piece's front onto each of its sides. Its
 * front is `+Z` and its left `+X`.
 *
 * In the frame of a side turned so, `+Z` leaves the piece and `+X` runs from left
 * to right for a person who stands there and faces it.
 */
export const FURNISH_SIDES: Readonly<
  Record<"front" | "left" | "back" | "right", number>
> = { front: 0, left: 1, back: 2, right: 3 };
