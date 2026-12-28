import type { IPartContact } from "./IPartContact";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/**
 * A round face, such as a button or the end of a knob, or with a thickness a round rim.
 *
 * What touches it is free to turn about its normal.
 *
 * @param radius The radius of the face, or of the circle in the middle of the rim, metres.
 * @param at Its middle.
 * @param turn Turns `+Y` out of the thing.
 * @param thickness The thickness of the rim, metres. Absent, it is the face inside the circle.
 */
export function roundContact(
  radius: PartMeasure,
  at: PartPoint,
  turn: PartTurn,
  thickness?: PartMeasure,
): IPartContact {
  return {
    at,
    turn,
    surface: {
      type: "round",
      radius,
      ...(thickness === undefined ? {} : { thickness }),
    },
    holds: { turnY: { type: "open" } },
  };
}
