/**
 * Whether two measures, places or groups of them are the same on both sides of
 * a person.
 *
 * Authored dimensions distinguish every change. A stored joint has single
 * precision, except for arithmetic roundoff at a zero coordinate. Computed
 * measurements taken along different paths can differ by one relative step.
 */
export function matchHumanSides(
  left: unknown,
  right: unknown,
  mode: "computed" | "authored" | "joint" = "computed",
): boolean {
  if (left === right) return true;
  if (isRecord(left) && isRecord(right))
    return [...new Set([...Object.keys(left), ...Object.keys(right)])].every((
      key,
    ) => matchHumanSides(left[key], right[key], mode));
  if (
    mode === "authored" ||
    typeof left !== "number" ||
    typeof right !== "number"
  )
    return false;
  if (mode === "joint" && left !== 0 && right !== 0)
    return Math.fround(left) ===
    Math.fround(right);
  return Math.abs(left - right) <=
    STEP * Math.max(1, Math.abs(left), Math.abs(right));
}

/** Relative spacing at a power of two in single precision. */
const STEP: number = 1 / 0x800000;

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}
