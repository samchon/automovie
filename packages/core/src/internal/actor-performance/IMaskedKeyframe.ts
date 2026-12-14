import type {
  AutoMovieEasing,
  IAutoMovieExpression,
} from "@automovie/interface";

import type { IMaskedKeyframePose } from "./IMaskedKeyframePose";

/** One keyframe of a motion masked to a body region. */
export interface IMaskedKeyframe {
  expression: IAutoMovieExpression | null;
  pose: IMaskedKeyframePose;
  time: number;
  easing: AutoMovieEasing;
  bezier: [number, number, number, number] | null;
}
