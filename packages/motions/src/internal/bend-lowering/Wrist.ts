import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The wrist's place in a posture: fixed, or on a carried surface. A trial
 * offers its same-pose displayed bones.
 */
export type Wrist = (
  posture: IAutoMovieMotionHumanPosture,
  bones?: IAutoMovieResolvedBones,
) => IAutoMovieVector3;
