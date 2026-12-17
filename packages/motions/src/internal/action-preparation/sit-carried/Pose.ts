import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Place one authored posture at a local second.
 */
export type Pose = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
  /** Carrier shared by the sites and poses at this one instant. */
  sample?: { frame?: IAutoMovieRigidTransform },
) => IAutoMovieMotionHumanPosture;
