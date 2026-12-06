import type { AutoMovieArchetypeQuadrupedLateralRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedLateralRestPlan";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedRestPlan";

/**
 * A rest clip, sternal or lateral.
 */
export type EquineLibertyRestClip<Id extends string, D extends string> =
  | AutoMovieArchetypeQuadrupedRestPlan.IClip<Id, D>
  | AutoMovieArchetypeQuadrupedLateralRestPlan.IClip<Id, D>;
