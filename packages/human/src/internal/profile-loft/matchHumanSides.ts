/**
 * Whether two measures, places or groups of them are the same on both sides of
 * a person.
 *
 * The skin is stored in single precision. Two numbers within one of its steps
 * are the same number, computed twice.
 */
export function matchHumanSides(left: unknown, right: unknown): boolean {
  if (isRecord(left) && isRecord(right))
    return [...new Set([...Object.keys(left), ...Object.keys(right)])].every((key) => matchHumanSides(left[key], right[key]));
  return left === right ||
    typeof left === "number" && typeof right === "number" &&
      Math.abs(left - right) <= STEP * Math.max(1, Math.abs(left), Math.abs(right));
}

/** The distance from one to the next number in single precision. */
const STEP: number = 1 / 0x800000;

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}
