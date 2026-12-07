import type {
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * The same-second thigh placement and the posture reader's yaw carrier.
 */
export interface ILap {
  /**
   * Receiver bones needed by the physical pairing.
   */
  bones: IAutoMovieResolvedBones;
  /**
   * The heading and mean height of the thighs' top surfaces.
   */
  frame: IAutoMovieRigidTransform;
}
