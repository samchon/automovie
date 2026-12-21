import type { HumanDistalSketch } from "./HumanDistalSketch";

/** Copy a measured contour while keeping its station and arc layout. */
export function readHumanDistalSketch<Site>(
  original: HumanDistalSketch<Site>, input: unknown,
): HumanDistalSketch<Site> {
  if (!Array.isArray(input)) throw new RangeError("Expected a section tuple.");
  const row = input;
  if (row.length !== original.length)
    throw new RangeError("A distal sketch must preserve its arc layout.");
  for (let i = 1; i < row.length; ++i) {
    const values = row[i];
    const expected = i < 5 ? 2 : i === 5 ? original[5].length : 4;
    if (!Array.isArray(values) || values.length !== expected)
      throw new RangeError("Invalid distal contact or arc count.");
    for (const value of values)
      if (!Number.isFinite(value) || (i >= 5 && !(value > 0 && value < 1)))
        throw new RangeError("Invalid distal contact or arc control.");
  }
  const contacts = [
    original[0], [row[1][0], row[1][1]], [row[2][0], row[2][1]],
    [row[3][0], row[3][1]], [row[4][0], row[4][1]],
  ] as const;
  const [a, b, c, d, e, f, g, h] = row[5];
  return original.length === 6
    ? [...contacts, [a, b, c, d]]
    : [...contacts, [a, b, c, d, e, f, g, h], [row[6][0], row[6][1], row[6][2], row[6][3]]];
}
