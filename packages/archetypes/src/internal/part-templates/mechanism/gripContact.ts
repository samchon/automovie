import type { IStandingBodies } from "../IStandingBodies";
import type { IPartContact } from "./IPartContact";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/**
 * A round bar that a hand closes round, free to turn about its length.
 *
 * @param length Its length along its own `+X`, metres.
 * @param radius The radius of the bar, metres.
 * @param at The middle of the bar.
 * @param turn Turns `+Y` toward the palm and `+X` along the bar.
 */
export function gripContact(
  length: PartMeasure,
  radius: PartMeasure,
  at: PartPoint,
  turn: PartTurn,
): IPartContact & IStandingBodies.ISite {
  return {
    at,
    turn,
    surface: { type: "span", length, radius },
    width: length,
    holds: { turnX: { type: "open" } },
  };
}
