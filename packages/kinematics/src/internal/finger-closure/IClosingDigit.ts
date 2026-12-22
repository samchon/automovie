import type {
  IAutoMovieJointPose,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IClosingLink } from "./IClosingLink";

/** A digit taken off its arm, for closing in the frame of the hand. */
export interface IClosingDigit {
  readonly links: readonly IClosingLink[];
  /** The farthest that a point of a segment can be from a joint before it, in metres, by joint and segment. */
  readonly levers: readonly (readonly number[])[];
  /** Where the segments' cores are in the hand with the joints at these angles. */
  place(joints: readonly IAutoMovieJointPose[]): readonly (readonly [Vector, Vector])[];
  /** The joints from these on at which the end of the last core is nearest to a point of the hand. */
  aim(joints: readonly IAutoMovieJointPose[], point: Vector): readonly IAutoMovieJointPose[];
}
