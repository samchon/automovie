import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IHandgunActionsHammer } from "./IHandgunActionsHammer";

/**
 * A Single Action Army's hammer travel at its spur, metres: half cock "about
 * three quarters inch from Safety position", the safety "about a quarter
 * inch" back, and full cock "FULLY back (about an inch and three quarters)",
 * Colt's Single Action Army instruction manual (1993), Sections 3 and 4
 * (https://vdoc.pub/documents/colt-single-action-army-6ej6kgerjtg0).
 */
export const HANDGUN_ACTIONS_HAMMER: Readonly<IHandgunActionsHammer> = {
  half: (0.25 + 0.75) * AutoMovieArchetypeUnits.INCH,
  full: 1.75 * AutoMovieArchetypeUnits.INCH,
};
