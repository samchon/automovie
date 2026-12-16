import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieProjectileState } from "../../physics/IAutoMovieProjectileState";

/** The incoming side of a contact in world coordinates. */
export interface IAutoMovieMotionFlightImpact {
  /** Film second of contact. */
  readonly time: number;

  /** Contacted surface identity. */
  readonly id: string;

  /** Point of contact on the surface, in metres. */
  readonly point: IAutoMovieVector3;

  /** Unit normal from the surface toward the sphere. */
  readonly normal: IAutoMovieVector3;

  /** World state immediately before impact. */
  readonly before: IAutoMovieProjectileState;
}
