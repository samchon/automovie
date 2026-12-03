import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Floor candidates below the performer. Horizontal-only floors collapse to
 * their lowest elevation.
 */
export type HumanAuditFloor = number | readonly HumanAuditGroundSurface[];

/** A plane's world pose and point expressed in its fixed frame. */
interface IHumanAuditGroundPlane {
  clearance: (world: IAutoMovieVector3) => number;
  pose: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform;
}

type HumanAuditGroundSurface = number | IHumanAuditGroundPlane;
