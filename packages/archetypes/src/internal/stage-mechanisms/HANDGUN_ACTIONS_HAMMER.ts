import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

/**
 * A single action revolver's hammer travel at its spur, metres.
 *
 * @reference Colt 1993, Single Action Army instruction manual, sections 3 and 4,
 *   https://vdoc.pub/documents/colt-single-action-army-6ej6kgerjtg0: the safety
 *   notch about a quarter inch back, half cock about three quarters beyond it
 *   and full cock about an inch and three quarters back.
 */
export const HANDGUN_ACTIONS_HAMMER: Readonly<
  AutoMovieArchetypeHandgun.IBuild["hammerTravel"]
> = {
  half: (0.25 + 0.75) * AutoMovieArchetypeUnits.INCH,
  full: 1.75 * AutoMovieArchetypeUnits.INCH,
};
