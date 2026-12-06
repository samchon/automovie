import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
} from "@automovie/interface";

/** A patch whose nearest point follows the displayed shoulder. */
export interface INearestPatch extends IAutoMovieMotionFrameTargetSurfacePatch<
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre
> {
  placement: IAutoMovieMotionFrameTargetSurfacePatch.INearest;
}
