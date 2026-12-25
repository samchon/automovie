import type { IAutoMovieEnvironmentCarrierDoors } from "./IAutoMovieEnvironmentCarrierDoors";
import type { IAutoMovieEnvironmentCarrierFitting } from "./IAutoMovieEnvironmentCarrierFitting";
import type { IAutoMovieEnvironmentCarrierLanding } from "./IAutoMovieEnvironmentCarrierLanding";

/**
 * A place at which cars stop and are entered and left.
 *
 * What stands there keeps clear of the cars all along the way. A finding names a
 * place where it does not, and how deep it reaches in.
 */
export interface IAutoMovieEnvironmentCarrierStop {
  /** Id, unique among the stops. */
  id: string;

  /** Id of the only car that stops here; every car when absent. */
  car?: string;

  /**
   * Where the car stops: metres along the way, which for a line count from the
   * content's origin, or the anchor of another entry to which its edge comes nearest.
   * A finding gives the distance that stays.
   */
  at: number | readonly [entry: string, ...anchors: string[]];

  /**
   * Id of the car's site through or over which one leaves it: an `aperture`, whose
   * `+Z` looks out, or a `surface`, left over the edge that lies nearest the outside
   * of the car.
   */
  site: string;

  /**
   * Distance between that edge and the landing, metres; 0 when absent.
   *
   * @minimum 0
   */
  gap?: number;

  /** The floor before it. Absent, it is the one of the anchor. */
  landing?: IAutoMovieEnvironmentCarrierLanding;

  /** Doors before it, beside those of the car; none when absent. */
  doors?: IAutoMovieEnvironmentCarrierDoors;

  /** What is fixed beside it, such as a call plate or a sign; none when absent. */
  fittings?: readonly IAutoMovieEnvironmentCarrierFitting[];
}
