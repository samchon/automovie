import type { IAutoMovieVehicle } from "./IAutoMovieVehicle";

/**
 * A single-track vehicle that leans into its turns.
 *
 * @todo Waits for the engine to roll bodies on contacts and to couple their
 *   joints. Then bodies, joints, contacts and couplings replace this type.
 */
export interface IAutoMovieVehicleTwoWheel<Link extends string = string> {
  /** Selects a single-track vehicle that leans into its turns. */
  type: "two-wheel";

  /**
   * Distance between the tyre contacts, metres; positive.
   *
   * @exclusiveMinimum 0
   */
  wheelbase: number;

  /**
   * Distance from the root back to the rear tyre's contact, metres;
   * nonnegative.
   *
   * @minimum 0
   */
  rear: number;

  /**
   * The steering head's caster angle from vertical, degrees, in `[0, 90)`.
   * Required for a turning `fork`. A rigid fork may carry its measured rest
   * angle without introducing a steering joint.
   *
   * @minimum 0
   * @exclusiveMaximum 90
   */
  caster?: number;

  /**
   * The fork's revolute link, a positive value turning left; a fork that does
   * not turn when absent.
   */
  fork?: Link;

  /**
   * The greatest lean, degrees from upright; positive. A trajectory whose steady
   * lean needs more at its speed is refused.
   *
   * @exclusiveMinimum 0
   */
  lean: number;

  /** The tyre profile the lean corrects for; a knife-edge tyre when absent. */
  tyre?: IAutoMovieVehicleTwoWheel.ITyre;

  /**
   * The height of the vehicle and rider's centre of mass above the ground,
   * metres; positive. With it the fork follows the curvature of the tyres'
   * contact path, `κ − h φ'' / (v² cos φ)`, which a leaning single-track
   * vehicle needs to roll into its lean (Cossalter, Motorcycle Dynamics,
   * 2006, chapter 1), so the fork turns briefly against a bend's entry: the
   * countersteer. Without it the fork follows the path's curvature.
   *
   * @exclusiveMinimum 0
   */
  height?: number;

  /** The road wheels. */
  wheels: IAutoMovieVehicle.IWheel<Link>[];

  /** The pedalled drive; unpowered or motor-driven when absent. */
  chain?: IAutoMovieVehicle.IChain<Link>;
}

/** Named shapes of `IAutoMovieVehicleTwoWheel`. */
export namespace IAutoMovieVehicleTwoWheel {
  /** The profile of a tyre, which moves its contact as the vehicle leans. */
  export interface ITyre {
    /**
     * Radius of the crown of the tyre's cross-section, metres.
     *
     * @minimum 0
     */
    crown: number;

    /** Height of the centre of mass above the ground upright, metres; above `crown`. */
    height: number;
  }
}
