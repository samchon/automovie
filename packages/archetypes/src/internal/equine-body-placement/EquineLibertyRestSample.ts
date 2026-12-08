import type { AutoMovieArchetypeQuadrupedLateralRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedLateralRestPlan";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedRestPlan";

/**
 * A rest clip's sample.
 */
export type EquineLibertyRestSample<Id extends string, D extends string> =
  | AutoMovieArchetypeQuadrupedRestPlan.ISample<Id, D>
  | AutoMovieArchetypeQuadrupedLateralRestPlan.ISample<Id, D>;
