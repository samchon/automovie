import type {
  IAutoMovieAngleRange,
  IAutoMovieJointAxes,
  IAutoMovieJointCoupling,
  IAutoMovieJointInterlock,
  IAutoMovieJointLimitRotation,
  IAutoMovieVector3,
} from "@automovie/interface";

/** An admitted joint: axes normalized, limits and couplings copied. */
export type IArticulatedJoint =
  | { type: "fixed" }
  | {
      type: "revolute" | "continuous" | "prismatic";
      axis: IAutoMovieVector3;
      limit: IAutoMovieAngleRange | null;
      coupling: IAutoMovieJointCoupling | null;
      interlock: IAutoMovieJointInterlock | null;
    }
  | {
      type: "spherical";
      axes: IAutoMovieJointAxes;
      limit: IAutoMovieJointLimitRotation;
      locked: readonly ("flexion" | "abduction" | "twist")[];
    };
