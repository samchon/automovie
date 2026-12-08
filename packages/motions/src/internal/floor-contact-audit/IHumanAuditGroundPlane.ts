import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A plane's world pose and point expressed in its fixed frame. */
export interface IHumanAuditGroundPlane {
  clearance: (world: IAutoMovieVector3) => number;
  pose: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform;
}
