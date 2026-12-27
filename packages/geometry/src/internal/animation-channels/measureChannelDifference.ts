import { hypotBinary64 } from "../binary64/binary64Operations";
import { angleAfterNormalize } from "../rotation/quaternion";

/**
 * Measure how far two values of one animated property are apart.
 *
 * `distance` is the length of the difference of two triples, `turn` the angle
 * in radians between two orientations, whose sign and length do not count, and
 * `component` the largest difference of one number.
 *
 * @returns Infinity where the values cannot be compared: none, a different
 *   number of components, or numbers that are no orientation.
 */
export function measureChannelDifference(
  measure: "distance" | "turn" | "component",
  a: ArrayLike<number>,
  b: ArrayLike<number>,
): number {
  if (!a.length || a.length !== b.length) return Infinity;
  if (measure === "distance") {
    const x: number = a[0]! - b[0]!;
    const y: number = a[1]! - b[1]!;
    const z: number = a[2]! - b[2]!;
    const square: number = x * x + y * y + z * z;
    // Outside these bounds a square loses its digits.
    return square >= 1e-300 && square <= 1e300
      ? Math.sqrt(square)
      : hypotBinary64(x, y, z);
  }
  if (measure === "turn") {
    if (a.length !== 4 || !orients(a) || !orients(b)) return Infinity;
    // Normalizing equal numbers again could turn them by a last bit.
    if (repeats(a, b, 1) || repeats(a, b, -1)) return 0;
    return angleAfterNormalize(
      { x: a[0]!, y: a[1]!, z: a[2]!, w: a[3]! },
      { x: b[0]!, y: b[1]!, z: b[2]!, w: b[3]! },
    );
  }
  let greatest: number = 0;
  for (let i: number = 0; i < a.length; ++i)
    greatest = Math.max(greatest, Math.abs(a[i]! - b[i]!));
  return greatest;
}

/** Whether four numbers have a direction, which zero and an overflow have not. */
function orients(q: ArrayLike<number>): boolean {
  const greatest: number = Math.max(
    Math.abs(q[0]!),
    Math.abs(q[1]!),
    Math.abs(q[2]!),
    Math.abs(q[3]!),
  );
  return greatest > 0 && greatest < Infinity;
}

function repeats(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  sign: number,
): boolean {
  return a[0] === sign * b[0]! && a[1] === sign * b[1]! &&
    a[2] === sign * b[2]! && a[3] === sign * b[3]!;
}
