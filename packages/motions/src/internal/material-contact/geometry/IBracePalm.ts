import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

export interface IBracePalm {
  side: AutoMovieHumanSide;
  bones: readonly AutoMovieHumanoidBone[];
  target: IAutoMovieMotionFrameTarget;
  check(
    shown: IAutoMovieResolvedBones,
  ): IAutoMovieResult<IAutoMovieMotionHumanContactWindow.IMaterial, IAutoMovieMotionError, null>;
}
