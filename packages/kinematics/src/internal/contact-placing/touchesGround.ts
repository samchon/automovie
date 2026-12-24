import type { IStatedDirection } from "./IStatedDirection";

/**
 * Whether what a relation states along the normal of its ground lets its end stand on it.
 *
 * An end that is held above its ground, or whose height nothing states, takes no place there.
 *
 * @param tolerance Metres that count as none.
 */
export function touchesGround(
  { type, least, most }: IStatedDirection,
  tolerance: number,
): boolean {
  if (type === "rested") return true;
  if (type !== "held" && type !== "bounded") return false;
  return (least === null ||
    least <= tolerance) &&
    (most === null ||
    most >= -tolerance);
}
