import { ascending } from "./ascending";

/**
 * Stitch two rings into triangles by advancing the lesser next phase.
 *
 * A step between two uses of one vertex adds nothing, so a ring of one vertex closes the
 * other ring with a fan.
 */
export function zipper(
  indices: number[],
  lower: readonly number[],
  lowerPhases: readonly number[],
  upper: readonly number[],
  upperPhases: readonly number[],
): void {
  if (!lower.length || !upper.length) return;
  const a = ascending(lower, lowerPhases);
  const b = ascending(upper, upperPhases);
  let left = lower.length;
  let right = upper.length;
  let low = a.index;
  let high = b.index;
  a.advance();
  b.advance();
  while (left || right) {
    if (!right || (left && a.phase <= b.phase)) {
      if (a.index !== low) indices.push(low, high, a.index);
      low = a.index;
      if (--left) a.advance();
    } else {
      if (b.index !== high) indices.push(low, high, b.index);
      high = b.index;
      if (--right) b.advance();
    }
  }
}
