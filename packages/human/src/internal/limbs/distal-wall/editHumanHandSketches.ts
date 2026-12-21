import type { HumanHandSketch } from "./HumanHandSketch";
import { readHumanDistalSketch } from "./readHumanDistalSketch";

/** Keep the wrist or buried web landing fixed, and match the complete joint address. */
export function editHumanHandSketches(
  source: readonly HumanHandSketch[],
  input: unknown,
): HumanHandSketch[] {
  if (!Array.isArray(input) || input.length === 0) throw new RangeError("Expected a hand sketch.");
  const rows = [...source];
  for (const row of input) {
    if (!Array.isArray(row) || !Array.isArray(row[0]) || row[0].length !== 2)
      throw new RangeError("Expected a hand section with a joint and signed offset.");
    const [joint, distance] = row[0];
    const index = source.findIndex(([[name, mm]]) => name === joint && mm === distance);
    const original = source[index];
    if (!original || index === 0 || rows[index] !== original)
      throw new RangeError("Expected a distinct section beyond the hand attachment.");
    rows[index] = readHumanDistalSketch(original, row);
  }
  return rows;
}
