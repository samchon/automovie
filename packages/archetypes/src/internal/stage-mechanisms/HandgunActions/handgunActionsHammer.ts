import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";

import { ESTIMATES } from "./ESTIMATES";

/*
 * The hammer's angle at a travel at its spur, degrees.
 * Parameter travel: The spur's travel, metres.
 * Returns: The angle.
 */
function hammer(travel: number): number {
  return travel / ESTIMATES.spur / AutoMovieArchetypeUnits.DEGREE;
}

export { hammer as handgunActionsHammer };
