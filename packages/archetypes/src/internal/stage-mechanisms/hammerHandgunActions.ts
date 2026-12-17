import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { HANDGUN_ACTIONS_ESTIMATES } from "./HANDGUN_ACTIONS_ESTIMATES";

/**
 * The hammer's angle at a travel at its spur, degrees.
 *
 * @param travel The spur's travel, metres.
 * @returns The angle.
 */
export function hammerHandgunActions(travel: number): number {
  return travel /
    HANDGUN_ACTIONS_ESTIMATES.spur /
    AutoMovieArchetypeUnits.DEGREE;
}
