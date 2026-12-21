import type { HumanToeSketch } from "./HumanToeSketch";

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
    if (row.length !== original.length)
      throw new RangeError("A toe sketch must preserve its arc layout.");
    for (let i = 1; i < row.length; ++i) {
      const values = row[i];
      const expected = i < 5 ? 2 : i === 5 ? original[5].length : 4;
      if (!Array.isArray(values) || values.length !== expected)
        throw new RangeError("Invalid toe contact or arc count.");
      for (const value of values)
        if (!Number.isFinite(value) || (i >= 5 && !(value > 0 && value < 1)))
          throw new RangeError("Invalid toe contact or arc control.");
    }
    const contacts = [
      original[0], [row[1][0], row[1][1]], [row[2][0], row[2][1]],
      [row[3][0], row[3][1]], [row[4][0], row[4][1]],
    ] as const;
    const [a, b, c, d, e, f, g, h] = row[5];
    rows[index] = original.length === 6
      ? [...contacts, [a, b, c, d]]
      : [...contacts, [a, b, c, d, e, f, g, h], [row[6][0], row[6][1], row[6][2], row[6][3]]];
  }
  return rows;
}
