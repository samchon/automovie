import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanContactWindow } from "./IAutoMovieMotionHumanContactWindow";

/**
 * A person's segment bearing the contact: the bone it lies along, where a
 * region's point and frame would not say which part of the segment.
 */
export interface IAutoMovieMotionHumanContactWindowPersonBone
  extends IAutoMovieMotionHumanContactWindow.IPersonSupport {
  /** Discriminant of the bone-segment support. */
  type: "bone";

  /** The supporting person's bone whose segment bears the contact. */
  bone: AutoMovieHumanoidBone;

  /** Never present: a bone support names no region. */
  region?: never;
}
