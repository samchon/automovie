import { AutoMovieEngineText } from "@automovie/engine";

/**
 * A mutual act's whole cast in one order, so each role of it finds the one
 * record.
 * Parameter subjects: Every performer's subject id, in any order.
 * Returns: The subject ids in code-unit order.
 */
export function cast(subjects: readonly string[]): readonly string[] {
  return [...subjects].sort(AutoMovieEngineText.compareCodeUnits);
}
