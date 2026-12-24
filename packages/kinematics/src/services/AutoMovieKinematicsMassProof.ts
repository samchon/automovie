import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { proveMassSupport } from "../internal/mass-movement/proveMassSupport";
import type { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";

/** Tell over an interval whether bodies stay on their contacts. */
export namespace AutoMovieKinematicsMassProof {
  /** What is asked, within one phase. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** The movement of the bodies and of what bears them. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Numbers of the bodies that are borne together. */
    readonly bodies: Int32Array;

    /** Number of the phase. */
    readonly phase: number;

    /**
     * Seconds of the phase that are asked. Absent, all of it. The shortest part that is
     * still cut remains the same part of the whole phase.
     */
    readonly within?: IAutoMovieMotionInterval;

    /** Forces and moments on the bodies from outside other than weight. */
    readonly applied: readonly AutoMovieKinematicsMassMovement.IApplied[];

    /** Greatest error of the reserve, metres. */
    readonly tolerance: number;

    /**
     * Metres at which the proof of a part ends, once its reserve is shown to be
     * greater. A check that only asks whether something tips over passes 0. Absent,
     * the reserve is found to `tolerance` everywhere.
     */
    readonly enough?: number;

    /**
     * Metres at which the phase is cut, so that the reserve of each part lies on one side.
     * A part below it has its least reserve to `tolerance`, and one above it may have more
     * than stated. Absent, a part may lie on both sides.
     */
    readonly border?: number;

    /**
     * Further seconds at which the phase is cut, such as those between which a caller wants
     * a number of its own. Parts that follow each other with the same reserve are still one.
     */
    readonly cuts?: readonly number[];
  }

  /** The reserve over a part of the phase. */
  export interface IReserve {
    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * Least reserve in it, metres, negative by what is missing. With `enough` it may
     * be greater than stated.
     */
    readonly reserve: number;

    /** Second at which the least reserve was read. */
    readonly worst: number;

    /** Whether the reserve is a bound over the whole interval or read at samples. */
    readonly by: "proof" | "samples";
  }

  /**
   * Bound the reserve against tipping of a movement that already exists.
   *
   * It is the question of the support at one moment, asked over all moments of a
   * phase. A phase with a positive reserve needs no movement of the mass to be
   * found. The parts follow each other without a gap. A phase without a contact is
   * refused, because a flight has no reserve.
   *
   * With `enough`, a part that fails is named as soon as one second of it is shown to
   * fail, so more may be missing than is stated. With a `border` the phase is also cut at the
   * seconds at which the reserve passes it, down to the least part that is still divided.
   * Where friction also has to hold a turn about the upright, the reserve is stated smaller than it is, by the part that this
   * turn takes of what friction can hold. Contacts that all go one way without a turn are
   * proved as those at rest. Contacts that turn or part from each other are read at the
   * ends of parts in which the load runs straight, which is told as `samples`. So are contacts
   * whose stated force, slip or axle changes over the phase. A link
   * without a mass and a contact without a friction are refused as `missing`.
   *
   * The cost grows with the pieces of the curves and the corners of the contacts.
   */
  export function prove(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IReserve[]> {
    return proveMassSupport(props);
  }
}
