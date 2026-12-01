import type {
  AutoMovieEasing,
  IAutoMovieExpression,
} from "@automovie/interface";
import type { IMaskMotionToRegionKeyframePose } from "./IMaskMotionToRegionKeyframePose";

/** One keyframe of a motion masked to a body region. */
export interface IMaskMotionToRegionKeyframe {
  expression: IAutoMovieExpression | null;
  pose: IMaskMotionToRegionKeyframePose;
  time: number;
  easing: AutoMovieEasing;
  bezier: [number, number, number, number] | null;
}
