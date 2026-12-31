import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { IPasses } from "../leg-solving/IPasses";

/** A retained force curve carries the findings of its original measurement. */
export interface IFollowedMeasure extends AutoMovieKinematicsMotionAddition.IFollowed {
  readonly findings?: readonly IPasses.IFinding[];
}
