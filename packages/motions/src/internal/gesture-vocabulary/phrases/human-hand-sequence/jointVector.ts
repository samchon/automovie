import type {
  IAutoMovieJointPose,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A joint's clinical angles as a vector, each missing angle at zero. */
export function jointVector(joint: IAutoMovieJointPose): IAutoMovieVector3 {
  return {
    x: joint.flexion ?? 0,
    y: joint.abduction ?? 0,
    z: joint.twist ?? 0,
  };
}
