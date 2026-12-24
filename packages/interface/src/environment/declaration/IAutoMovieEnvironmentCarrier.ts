import type { IAutoMovieMotionSpatialPath } from "../../motion/command/movement/IAutoMovieMotionSpatialPath";
import type { IAutoMovieEnvironmentCarrierCar } from "./IAutoMovieEnvironmentCarrierCar";
import type { IAutoMovieEnvironmentCarrierCasing } from "./IAutoMovieEnvironmentCarrierCasing";
import type { IAutoMovieEnvironmentCarrierLine } from "./IAutoMovieEnvironmentCarrierLine";
import type { IAutoMovieEnvironmentCarrierSection } from "./IAutoMovieEnvironmentCarrierSection";
import type { IAutoMovieEnvironmentCarrierStop } from "./IAutoMovieEnvironmentCarrierStop";
import type { IAutoMovieEnvironmentCoupling } from "./IAutoMovieEnvironmentCoupling";

/**
 * Cars that run along one way and stop at places on it, such as a lift, a railway,
 * a cable car, a ferry or a moving stage.
 *
 * Nothing here moves: a motion carries the cars along the published track and stops
 * them at the published distances. Two neighbouring stops of a car are joined by a
 * link of the route graph. Anchors:
 *
 * - `<car>` and `<car>/<id>`: a car at rest, and its joints and sites.
 * - `stops/<stop>`: the edge over which one leaves the car held there, `+Y` up and
 *   `+Z` out of the car.
 * - `stops/<stop>/approach`: the far edge of the landing, or the outer face of the
 *   wall with the doors, facing like the edge.
 * - `stops/<stop>/<fitting>`: the named site of a fitting.
 *
 * Its parts are `<car>`, `<section>`, `walls`, and at a stop `stops/<stop>/landing`,
 * `stops/<stop>/doors` and `stops/<stop>/<fitting>`.
 */
export interface IAutoMovieEnvironmentCarrier {
  /** Discriminator. */
  type: "carrier";

  /**
   * The way in the content's frame: a path, along which a car turns, or a straight
   * line, along which it keeps the turn of the content.
   */
  way: IAutoMovieMotionSpatialPath | IAutoMovieEnvironmentCarrierLine;

  /**
   * Whether a car on a path stays level and turns about the vertical only, as one
   * that hangs from a cable does. False when absent.
   */
  level?: boolean;

  /**
   * The cars, apart from each other at rest.
   *
   * @minItems 1
   */
  cars: readonly IAutoMovieEnvironmentCarrierCar[];

  /** The stops; none when absent. */
  stops?: readonly IAutoMovieEnvironmentCarrierStop[];

  /** What lies along the way, such as rails, a beam or a cable; none when absent. */
  sections?: readonly IAutoMovieEnvironmentCarrierSection[];

  /** Walls around the cars along the whole way, such as a shaft or a tunnel. */
  casing?: IAutoMovieEnvironmentCarrierCasing;

  /** Joints that follow the cars or each other, by paths below the entry; none when absent. */
  couplings?: readonly IAutoMovieEnvironmentCoupling[];
}
