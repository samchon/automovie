import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/** A pole the middle joint bends toward, read live (Godot's pole node). */
export interface IAutoMovieMotionHumanReachPole {
  /** The variant's tag: `pole`. */
  type: "pole";
  /** The pole's frame; its origin is the point bent toward. */
  target: IAutoMovieMotionFrameTarget;
}
