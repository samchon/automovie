import type { IPartContact } from "./IPartContact";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/**
 * A straight working line, such as a sill that a foot steps over.
 *
 * @param length Its length along its own `+X`, metres.
 * @param at Its middle.
 * @param turn Turns `+Y` out of the thing and `+X` along the line.
 */
export function edgeContact(length: PartMeasure, at: PartPoint, turn: PartTurn): IPartContact {
  return { at, turn, surface: { type: "span", length }, width: length };
}
