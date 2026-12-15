import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";

/**
 * One committed stride's gait, lead and explicitly selected rein-back
 * footfalls.
 */
export interface IQuadrupedStridePlanStride extends AutoMovieArchetypeQuadrupedGait.IStride {
  /** Backing on alternating diagonals; absent otherwise. */
  reinBack?: true;
}
