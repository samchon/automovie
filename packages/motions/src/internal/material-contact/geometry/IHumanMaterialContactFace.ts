import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
/**
 * Model-local plane with an ordered boundary in the local XZ plane.
 */
export interface IHumanMaterialContactFace {
  /**
   * Frame carrying +Y out of the material.
   */
  frame: IAutoMovieRigidTransform;
  /**
   * Boundary in the frame's local XZ plane, metres.
   */
  outline: readonly IAutoMovieVector3[];
}
