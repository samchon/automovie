import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionTransformTrack,
} from "@automovie/interface";

/** Exact source dependencies of a private transform reader. */
export type IMotionFrameProjection = {
  /** Publication always detaches the result and its channel. */
  readonly frame: IAutoMovieMotionTransformTrack;

  /** Producer attribution is absent when diagnostics are disabled. */
  readonly producer?: IAutoMovieMotionOccurrence;
  readonly generation: number;
} & (
  | { readonly type: "track" }
  | { readonly type: "capture"; readonly plan: IAutoMovieMotionEntityPlan; readonly instant: number }
  | { readonly type: "composeFrame"; readonly parent: IAutoMovieMotionTransformTrack; readonly local: IAutoMovieMotionTransformTrack }
);
