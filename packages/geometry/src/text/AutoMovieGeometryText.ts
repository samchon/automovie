import {
  compareCodeUnits as compareCodeUnitsInternal,
} from "../internal/text-order/compareCodeUnits";
/** Deterministic text helpers shared by Engine operations. */
export namespace AutoMovieGeometryText {
  /**
   * Compare two strings lexicographically by UTF-16 code units.
   *
   * Return -1, 0 or 1 for less, equal or greater. Case is significant, and a
   * shared prefix sorts before a longer string. Unicode normalization and
   * locale are caller choices.
   */
  export function compareCodeUnits(a: string, b: string): number {
    return compareCodeUnitsInternal(a, b);
  }
}
