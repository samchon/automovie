import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindowPropSupport,
} from "@automovie/interface";

import type { IFlightLandFoot } from "./IFlightLandFoot";
import type { IFlightLandTouchdown } from "./IFlightLandTouchdown";

/** A touchdown on its bearing feet. */
export interface IFlightLandFeet {
  /** The second of the touchdown on the performer's clock. */
  readonly start: number;

  /** The second the body stands. */
  readonly end: number;

  /** The clock's last second. */
  readonly clockEnd: number;

  /** The arriving body. */
  readonly touchdown: IFlightLandTouchdown;

  /** The feet that bear it, one or both. */
  readonly feet: Partial<Record<AutoMovieHumanSide, IFlightLandFoot>>;

  /** The height of their support, world metres. */
  readonly ground: number;

  /** The knee's deepest flexion, degrees; the source's travel when absent. */
  readonly depth?: number;

  /** The support; the ground when absent. */
  readonly on?: IAutoMovieMotionHumanContactWindowPropSupport;
}
