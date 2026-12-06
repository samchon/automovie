import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
} from "@automovie/interface";

/**
 * The empty table returned when neither the bones nor the host declare axes.
 */
export const NO_JOINT_AXES: Readonly<
  Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
> = {};
