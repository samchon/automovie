import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import { prepareTravel } from "../internal/staged-motion/prepareTravel";

/** Give the links of a movement as the proof of distances reads them. */
export namespace AutoMovieKinematicsLinkTravel {
  /** What is asked. */
  export interface IProps {
    /** The movement. */
    readonly movement: IPieces | IMotion;

    /** Numbers of the bodies. What holds one of them is added. */
    readonly bodies: Int32Array;

    /** Seconds in which no body changes its holder. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** A movement that is still being solved. */
  export interface IPieces {
    /** The variant. */
    readonly type: "pieces";

    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The curves of its bodies. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];
  }

  /** A finished motion. */
  export interface IMotion {
    /** The variant. */
    readonly type: "motion";

    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;
  }

  /** The links with their movement. */
  export interface ITravel {
    /** All links in one list, a carrier before what it carries. */
    readonly links: readonly AutoMoviePhysicsClearancePreparing.ILink[];

    /** Number of the first link of each body, by the body's number, or -1 for one that is not here. */
    readonly first: Int32Array;

    /** Seconds at which a curve has a knot, rising. */
    readonly knots: Float64Array;

    /**
     * Seconds at which a value or a rate jumps, rising. `vary` and `bend` hold over any
     * span without one inside.
     */
    readonly jumps: Float64Array;

    /** Place all links at a second, given as the only parameter. */
    readonly place: AutoMoviePhysicsClearanceProof.IProps["place"];

    /** Bound the movement of each link against its carrier between two seconds. */
    readonly vary: AutoMoviePhysicsClearanceProof.IProps["vary"];

    /** Bound its speed and acceleration between two seconds. */
    readonly bend: NonNullable<AutoMoviePhysicsClearanceProof.IProps["bend"]>;

    /**
     * Lazy changing solids and surface-travel bounds for links whose shape
     * varies with a form control over the interval. Absent when all solids are fixed.
     */
    readonly shapes?: AutoMoviePhysicsClearanceProof.IShapes;
  }

  /** Link placements alone, without the bounds and tracks of a clearance proof. */
  export interface IPlaces {
    /** Number of links in the frame array. */
    readonly count: number;

    /** First link per body in the same order as a full travel, or -1 when absent. */
    readonly first: Int32Array;

    /** Write seven components per link on the requested side of the second. */
    readonly place: (
      second: number,
      side: AutoMovieCompilerSide,
      out: Float64Array,
    ) => void;
  }

  /** Prepare just the frames of the same links, with the same findings. */
  export function prepare(
    props: IProps,
    need: "places",
  ): IAutoMovieStagingResult<IPlaces, IPlaces>;

  /**
   * Prepare places and bounds of all links over an interval.
   *
   * All functions follow from the curves alone and give the same numbers in any
   * order of calls. The bound is that of the way which a joint covers and not of the
   * straight distance between two seconds, so a turn there and back is counted.
   *
   * A body that changes its holder in the interval, or whose way is not known over all of
   * it, is left out with an error, and so is what it holds: its number in `first` is -1.
   * All others are there. An interval that runs backwards is read from its earlier end. A
   * reading costs one step for each link.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieStagingResult<ITravel, ITravel>;
  export function prepare(
    props: IProps,
    need?: "places",
  ): IAutoMovieStagingResult<ITravel | IPlaces, ITravel | IPlaces> {
    return prepareTravel(props, need);
  }
}
