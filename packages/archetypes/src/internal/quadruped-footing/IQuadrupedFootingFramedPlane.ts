import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";
import type { IQuadrupedFootingPlaneFrame } from "./IQuadrupedFootingPlaneFrame";

/**
 * An authored plane with its upward normal and the frame that levels it.
 */
export interface IQuadrupedFootingFramedPlane extends IQuadrupedFootingPlaneFrame {
  /** The authored plane. */
  plane: AutoMovieArchetypeQuadrupedFooting.IPlane;
}
