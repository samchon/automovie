import type { IPartContact } from "./IPartContact";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/** A place that something is brought to, such as the mouth of a tap or a slot for a coin. */
export function pointContact(at: PartPoint, turn: PartTurn): IPartContact {
  return { at, turn, surface: { type: "point" } };
}
