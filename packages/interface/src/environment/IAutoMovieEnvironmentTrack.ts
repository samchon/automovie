import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieMotionSpatialPath } from "../motion/command/movement/IAutoMovieMotionSpatialPath";
import type { IAutoMovieEnvironmentCoupling } from "./declaration/IAutoMovieEnvironmentCoupling";

/** The way of the cars of a carrier, parameterized by arc distance separately from elapsed time. */
export interface IAutoMovieEnvironmentTrack {
  /** Id of the carrier's entry. */
  readonly id: string;

  /** Track to world, in metres. */
  readonly frame: IAutoMovieRigidTransform;

  /** Carrier-local centre line and banking. */
  readonly path: IAutoMovieMotionSpatialPath;

  /** Compiled centre-line length in metres. */
  readonly length: number;

  /** Rest distance along the track in metres by car id. */
  readonly rest: Readonly<Record<string, number>>;

  /** Boarding distance along the track in metres by station id. */
  readonly stops: Readonly<Record<string, number>>;

  /** Built sections in declaration order. Absent or empty when there are none. */
  readonly sections?: readonly IAutoMovieEnvironmentTrack.ISection[];

  /**
   * Couplings with paths relative to this carrier and numeric rows before
   * extension to the limits of travel. Absent or empty when there are none.
   */
  readonly couplings?: readonly IAutoMovieEnvironmentCoupling.IResolved[];
}

export namespace IAutoMovieEnvironmentTrack {
  /** The cross section swept along the track. */
  export interface ISection {
    /** Local section name. */
    readonly id: string;

    /** Closed outlines in the track's local XY plane, in metres. */
    readonly outlines: readonly (readonly IAutoMovieVector2[])[];
  }
}
