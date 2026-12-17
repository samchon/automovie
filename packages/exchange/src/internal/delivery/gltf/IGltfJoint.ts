import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A skeletal bind stays rigid even when the source rest field has scale. */
export interface IGltfJoint {
  /**
   * Node carrying the rigid frame.
   *
   * @minimum 0
   */
  readonly index: number;
  /** Joint rest placement in model space. */
  readonly bind: IAutoMovieRigidTransform;
  /** Whether scale applies only to this joint's weighted skin. */
  readonly stretch: boolean;
  /** Inverse bind computed on first palette use. */
  inverse?: number[];
  /**
   * Scale-only child used by the deforming palette.
   *
   * @minimum 0
   */
  deform?: number;
}
