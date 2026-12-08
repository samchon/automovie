import { QUANTITY_MAX_CONTRIBUTORS } from "../internal/quantity-takeoff/QUANTITY_MAX_CONTRIBUTORS";

/**
 * How many owners one quantity finding may name.
 *
 * The same bound, for the same reason, as the render report's contributor list:
 * a take-off has to name the few owners worth acting on and count the rest, or
 * the artifact somebody orders material from grows with the building until
 * nobody reads it. What the bound leaves out is counted and summed, never
 * dropped, so the named owners and the total always reconcile.
 */
export const AutoMovieEngineQuantityMaxContributors: number = QUANTITY_MAX_CONTRIBUTORS;
