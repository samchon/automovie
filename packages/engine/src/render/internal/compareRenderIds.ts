import { compareCodeUnits } from "../../text/internal/compareCodeUnits";

/*
 * Compare two strings by UTF-16 code unit.
 *
 * The order is the engine's one ordinal comparator
 * (`AutoMovieEngineText.compareCodeUnits`), the native default string sort's
 * order without locale collation. This name applies it to ids extracted
 * from records on every host.
 */
export function compareRenderIds(left: string, right: string): number {
  return compareCodeUnits(left, right);
}
