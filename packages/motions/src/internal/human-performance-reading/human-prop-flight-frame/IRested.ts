import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A prop at rest on what it struck.
 */
export interface IRested {
  /** Its rotation there. */
  rotation: IAutoMovieQuaternion;

  /** Its world frame at a film second. */
  frame: (t: number) => IAutoMovieRigidTransform;
}
