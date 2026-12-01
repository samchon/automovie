import type {
  AutoMovieEasing,
  IAutoMovieExpression,
} from "@automovie/interface";
import type { IMaskMotionToRegionKeyframePose } from "./IMaskMotionToRegionKeyframePose";

export interface IMaskMotionToRegionKeyframe {
  expression: IAutoMovieExpression | null;
  pose: IMaskMotionToRegionKeyframePose;
  time: number;
  easing: AutoMovieEasing;
  bezier: [number, number, number, number] | null;
}
