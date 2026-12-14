import { FULL_TURN_EPSILON } from "../internal/built-environment-limits/FULL_TURN_EPSILON";

/**
 * Slack, in radians, on the full turn a revolute panel may travel.
 *
 * `validateBuiltEnvironment` and the swept-envelope solver
 * `AutoMovieCoreBuiltEnvironment.openingSweepEnvelope` both read this constant: the cap is what bounds
 * the solver's critical-angle walk, so a range the validator waved through but
 * the solver could not enumerate would be a hang rather than a disagreement.
 */
export const AutoMovieCoreFullTurnEpsilon: number = FULL_TURN_EPSILON;
