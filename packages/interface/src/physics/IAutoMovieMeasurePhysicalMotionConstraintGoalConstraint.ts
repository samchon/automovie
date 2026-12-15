import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMeasurePhysicalMotionConstraint } from "./IAutoMovieMeasurePhysicalMotionConstraint";

/** A Euclidean endpoint error against a desired point. */
export interface IAutoMovieMeasurePhysicalMotionConstraintGoalConstraint
  extends IAutoMovieMeasurePhysicalMotionConstraint.IConstraintBase {
  /** Euclidean endpoint error. */
  kind: "goal";

  /** Actual displayed witness. */
  point: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;

  /**
   * Synchronous desired world point in metres at the sampled film second;
   * must be finite and stable for that time. The audit neither retains nor
   * mutates the returned point.
   */
  target: (t: number) => IAutoMovieVector3;
}
