import type { HumanToeSketch } from "./HumanToeSketch";
import { readHumanDistalSketch } from "./readHumanDistalSketch";

/**
 * Replace complete sections by their signed distance from the hinge.
 * The buried web registration depends on the first section. Keep that
 * section, the pole and the number of arcs fixed for each ray.
 */
export function editHumanToeSketches(
  source: readonly HumanToeSketch[],
  input: unknown,
): HumanToeSketch[] {
  if (!Array.isArray(input) || !input.length)
    throw new RangeError("Expected at least one toe sketch.");
  const rows = [...source];
  for (const row of input) {
    if (!Array.isArray(row))
      throw new RangeError("Expected a toe section tuple.");
    const index = source.findIndex(([offset]) => offset === row[0]);
    const original = source[index];
    if (!original || index === 0 || rows[index] !== original)
      throw new RangeError("Expected a distinct toe station beyond the web.");
    rows[index] = readHumanDistalSketch(original, row);
  }
  return rows;
}
