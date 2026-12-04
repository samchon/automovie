import { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";

/**
 * One committed stride's gait, lead and explicitly selected rein-back
 * footfalls.
 */
export interface IStride extends AutoMovieArchetypeQuadrupedGait.IStride {
  /** Backing on alternating diagonals; absent otherwise. */
  reinBack?: true;
}
