import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A physical shape and the frame of its carrying bone.
 */
export interface IHeldSupportMaterial {
  /**
   * The carried shape in bone-local metres.
   */
  shape: IAutoMoviePhysicalShape;
  /**
   * The bone's rigid frame in wrist-local or world metres.
   */
  pose: IAutoMovieRigidTransform;
}
