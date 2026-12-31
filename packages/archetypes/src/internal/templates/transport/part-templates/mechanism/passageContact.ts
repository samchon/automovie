import type { IPartContact } from "./IPartContact";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/**
 * An opening that a person or a load goes through.
 *
 * @param size Its clear width along its own `+X` and its clear height, metres.
 * @param at The middle of its foot.
 * @param turn Turns `+Y` up and `+Z` the way through.
 */
export function passageContact(
  size: readonly [width: PartMeasure, height: PartMeasure],
  at: PartPoint,
  turn: PartTurn,
): IPartContact {
  const [width, height] = size;
  return { at, turn, surface: { type: "span", length: width }, width, height };
}
