import type { IAutoMovieResolvedJointAngles } from "@automovie/interface";

/** Angles read off a rotation, with their chart choice's own score. */
export interface IJointRotationScore {
  /** The angles read. */
  angles: IAutoMovieResolvedJointAngles;

  /** Selected ROM overshoot in degrees, when present. */
  overshoot: number | undefined;
}
