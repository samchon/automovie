import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { IPasses } from "../leg-solving/IPasses";

/** A retained curve carries the findings of its original measurement. */
export interface IFollowedMeasure extends AutoMovieKinematicsMotionAddition.IFollowed {
  /**
   * Error that its factors were allowed when it was measured. A curve whose sources have not moved
   * holds only where the same error is allowed again. Absent, only a force keeps it.
   */
  readonly allowed?: number;

  readonly findings?: readonly IPasses.IFinding[];
}
