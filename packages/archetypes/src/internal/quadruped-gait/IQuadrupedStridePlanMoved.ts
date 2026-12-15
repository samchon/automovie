import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * A moved landing: the phase one hoof's landing of one index takes instead of
 * its gait's.
 */
export interface IQuadrupedStridePlanMoved {
  /**
   * The hoof.
   */
  limb: AutoMovieArchetypeQuadrupedBody.Limb;
  /**
   * The landing's index, the stride it belongs to under the gait.
   */
  index: number;
  /**
   * Its new absolute phase.
   */
  phase: number;
}
