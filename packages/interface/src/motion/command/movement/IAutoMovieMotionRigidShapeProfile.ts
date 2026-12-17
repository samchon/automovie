import type { IAutoMoviePhysicalProfile } from "../../../physics/IAutoMoviePhysicalProfile";

/** A measured single-segment physical profile. */
export interface IAutoMovieMotionRigidShapeProfile {
  /** A measured profile. */
  readonly type: "profile";

  /** The body's name in cues. */
  readonly id: string;

  /** Its colliders, mass and surface. */
  readonly profile: IAutoMoviePhysicalProfile;
}
