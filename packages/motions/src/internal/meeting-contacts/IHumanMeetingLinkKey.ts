import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The actor's underlying pose and all receiving frames at one hold key. */
export interface IHumanMeetingLinkKey {
  time: number;
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
  bones: IAutoMovieResolvedBones;
  frames: readonly IAutoMovieRigidTransform[];
}
