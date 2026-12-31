import type { AutoMovieArchetypeQuadrupedBody } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLead } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedLead";
import type { AutoMovieArchetypeEquid } from "../support/AutoMovieArchetypeEquid";

/**
 * Authored construction choices, independent of the reference cohort's
 * traits.
 */
export interface ICreateCohortQuadrupedParams {
  readonly detail?: "low" | "high";
  /** Optional instance identity. */
  id?: string;
  /**
   * Positive complete kilograms; omission is valid only with a measured
   * bare-reference mass.
   *
   * @exclusiveMinimum 0
   */
  mass?: number;
  /**
   * What makes this animal another breed, age or individual than its cohort's
   * mean: its size, its proportions and what its joints allow.
   */
  build?: AutoMovieArchetypeQuadrupedBody.IBuild;
  /** Explicit physical collar/lead dimensions; absent means no lead is drawn. */
  lead?: AutoMovieArchetypeQuadrupedLead.IParams;
  /** A saddle, a harness or other tack, laid on this animal's own body. */
  tack?: AutoMovieArchetypeEquid.IWornTack;
}
