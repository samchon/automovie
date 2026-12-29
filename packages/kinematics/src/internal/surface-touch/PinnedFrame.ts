import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A fixed view of a rolling site. Its original frame still names the loose matter. */
export type PinnedFrame = IAutoMovieResolvedFrameFixed & {
  readonly pin?: IAutoMovieRigidTransform;
};
