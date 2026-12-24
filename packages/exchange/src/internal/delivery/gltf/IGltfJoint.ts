import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** The node of a link. It is rigid, at rest and in motion. */
export interface IGltfJoint {
  /**
   * Node carrying the rigid frame.
   *
   * @minimum 0
   */
  readonly index: number;
  /** Place at rest in the frame of the model. */
  readonly bind: IAutoMovieRigidTransform;
  /** Inverse bind computed on first palette use. */
  inverse?: number[];
}
