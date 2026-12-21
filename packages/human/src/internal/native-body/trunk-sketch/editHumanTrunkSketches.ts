import type { HumanTrunkSketch } from "./HumanTrunkSketch";

/**
 * Replace complete two-dimensional sections by material address. A row
 * is in its parent's anatomical frame, before length edits. The provider
 * owns the station set and retains unedited rows and their port addresses.
 */
export function editHumanTrunkSketches(
  original: readonly HumanTrunkSketch[],
  input: unknown,
): HumanTrunkSketch[] {
  if (!Array.isArray(input) || !input.length)
    throw new RangeError("Expected a nonempty list of trunk sketches.");
  const result = [...original];
  for (const row of input) {
    if (!Array.isArray(row) || row.length !== 7)
      throw new RangeError("Expected a complete trunk sketch.");
    const [bone, height, front, back, flank, anterior, posterior] = row;
    const index = original.findIndex(([name, station]) => name === bone && station === height);
    if (index < 0 || bone === "head" || result[index] !== original[index])
      throw new RangeError("Expected a distinct pelvis or thorax sketch station.");
    if (!Number.isFinite(front) || !Number.isFinite(back) ||
        !Array.isArray(flank) || flank.length !== 2 || !flank.every(Number.isFinite) ||
        !(flank[1] > 0 && front > flank[0] && flank[0] > back))
      throw new RangeError("Invalid sagittal or flank contact.");
    function pair(values: unknown): HumanTrunkSketch[5] {
      if (!Array.isArray(values) || (values.length !== 2 && values.length !== 3) ||
          !values.every((value) => Number.isFinite(value) && value > 0 && value < 1))
        throw new RangeError("Expected median fullness and one or two rational shoulders.");
      return values.length === 2
        ? [values[0], values[1]]
        : [values[0], values[1], values[2]];
    }
    result[index] = [
      bone, height, front, back, [flank[0], flank[1]], pair(anterior), pair(posterior),
    ];
  }
  return result;
}
