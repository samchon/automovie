import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IOccurrence } from "./IOccurrence";
import { compareNullable } from "./compareNullable";

/*
 * Order two occurrences by what a reader sorts a schedule on, identity last.
 *
 * The identity tiebreak decides the member order within a type row and the
 * order of two alike rooms, so neither depends on declaration order.
 *
 * Compare kind, stringified model, optional width/height, basis and id using
 * shared ordinal text order. Admitted measurements are a premise; this
 * constant-field comparator allocates no retained state and never mutates
 * occurrences.
 */
export function compareOccurrences(
  left: IOccurrence,
  right: IOccurrence,
): number {
  return (
    compareCodeUnits(left.kind, right.kind) ||
    compareCodeUnits(String(left.model), String(right.model)) ||
    compareNullable(left.width, right.width) ||
    compareNullable(left.height, right.height) ||
    compareCodeUnits(left.basis, right.basis) ||
    compareCodeUnits(left.id, right.id)
  );
}
