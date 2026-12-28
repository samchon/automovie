import type { IPartContact } from "./IPartContact";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/**
 * A flat rectangle that a hand, a foot or a load touches.
 *
 * @param size Its width along its own `+X` and its depth along its own `+Z`, metres.
 * @param at Its middle.
 * @param turn Turns `+Y` out of the thing.
 */
export function padContact(
  size: readonly [width: PartMeasure, depth: PartMeasure],
  at: PartPoint,
  turn: PartTurn,
): IPartContact {
  const [width, depth] = size;
  return { at, turn, surface: { type: "rectangle", width, depth }, width, depth };
}
