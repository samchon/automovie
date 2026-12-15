import type { AutoMovieArchetypeQuadrupedLateralRestPlan } from "../../animals/domestic/AutoMovieArchetypeQuadrupedLateralRestPlan";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/domestic/AutoMovieArchetypeQuadrupedRestPlan";

/**
 * A rest clip, sternal or lateral.
 */
export type EquineLibertyRestClip<Id extends string, D extends string> =
  | AutoMovieArchetypeQuadrupedRestPlan.IClip<Id, D>
  | AutoMovieArchetypeQuadrupedLateralRestPlan.IClip<Id, D>;
