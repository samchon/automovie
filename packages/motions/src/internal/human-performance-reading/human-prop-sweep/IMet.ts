import type {
  IAutoMovieMotionHumanPropFlight,
  IAutoMoviePhysicalShape,
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Surface as HumanPropSweepCollidersSurface } from "../../prop-contact/human-prop-sweep-colliders/Surface";

/**
 * A collider of one sweep, with what meeting it strikes.
 */
export interface IMet {
  /**
   * The collider.
   */
  collider: IAutoMovieProjectileFirstContact.ICollider;

  /**
   * What a contact at a world point and film second strikes.
   */
  struck: (
    point: IAutoMovieVector3,
    t: number,
  ) => IAutoMovieMotionHumanPropFlight.IStruck;

  /**
   * How its surface moves at its point nearest a flight segment; none at rest.
   */
  surface: HumanPropSweepCollidersSurface | undefined;

  /**
   * A prop's shape.
   */
  shape: IAutoMoviePhysicalShape | undefined;
}
