import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";

/**
 * The index of a segment of the arm, in the order of `OWNERS`.
 */
export function indexOf(owner: HumanArmSegment): number {
  return owner === "upper" ? 0 : owner === "lower" ? 1 : 2;
}
