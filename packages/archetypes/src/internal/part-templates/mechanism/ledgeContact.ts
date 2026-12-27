import type { IPartContact } from "./IPartContact";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";
import { times } from "./times";

/**
 * A board's edge that fingers hook round, such as a table top taken from below.
 *
 * @param length How much of the edge is free, metres along its own `+X`.
 * @param thickness What the fingers close round, metres.
 * @param at The middle of the thickness.
 * @param turn Turns `+Y` toward the palm and `+X` along the edge.
 */
export function ledgeContact(
  length: PartMeasure,
  thickness: PartMeasure,
  at: PartPoint,
  turn: PartTurn,
): IPartContact {
  return {
    at,
    turn,
    surface: { type: "span", length, radius: times(0.5, thickness) },
    width: length,
  };
}
