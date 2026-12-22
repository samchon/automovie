import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * A point the elbow or the knee turns toward, read live (Godot's pole node).
 *
 * It states a preference. The limb takes the turn nearest it among those that
 * its goal, its joint ranges and its clearance admit, and no refusal names it.
 */
export interface IAutoMovieMotionHumanReachPole {
  /** The variant's tag: `pole`. */
  type: "pole";
  /** The pole's frame; its origin is the point bent toward. */
  target: IAutoMovieMotionFrameTarget;
}
