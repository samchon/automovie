import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

export interface IBracePalm {
  side: AutoMovieHumanSide;
  bones: readonly AutoMovieHumanoidBone[];
  target: IAutoMovieMotionFrameTarget;
  check(shown: IAutoMovieResolvedBones): IAutoMovieMotionHumanContactWindow.IMaterial;
}
