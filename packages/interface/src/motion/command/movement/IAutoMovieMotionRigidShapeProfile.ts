import type { IAutoMoviePhysicalProfile } from "../../../physics/IAutoMoviePhysicalProfile";

/**
 * A measured single-segment physical profile.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidShapeProfile {
  /** A measured profile. */
  readonly type: "profile";

  /** The body's name in cues. */
  readonly id: string;

  /** Its colliders, mass and surface. */
  readonly profile: IAutoMoviePhysicalProfile;
}
