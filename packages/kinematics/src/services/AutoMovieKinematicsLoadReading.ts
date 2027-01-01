import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { findLoadOver } from "../internal/motion-measuring/findLoadOver";
import { prepareRelationLoads } from "../internal/motion-measuring/prepareRelationLoads";
import { readRelationLoads } from "../internal/motion-measuring/readRelationLoads";
import type { AutoMovieKinematicsMassSupport } from "./AutoMovieKinematicsMassSupport";

/** Read what the relations of a motion bear at one second. */
export namespace AutoMovieKinematicsLoadReading {
  /** What is prepared once for reading loads across timestamps. */
  export interface IPrepareProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of its moments. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;
  }

  /** Prepared relation-load reader whose context, index, and bearing tables are built once. */
  export interface IReader {
    /** Fixed statement order and occurrence slots in occurrences-only mode. Owned by the reader. */
    readonly index?: Int32Array;

    /** Read the load of each relation of the motion at one second and side, in their order. */
    readonly read: (
      second: number,
      side: AutoMovieCompilerSide,
    ) => readonly (Load | null)[];

    /**
     * Search a bound as in {@link over}. A subinterval of a proved standing span
     * reuses its force. A moving span still checks each side and drawn frame and bounds the time between them.
     */
    readonly over: (query: Pick<IOverProps, "relation" | "interval" | "most">) => IOver;
  }

  /** What is read. */
  export interface IProps extends IPrepareProps {
    /** The second. */
    readonly second: number;

    /** From which side it is read. */
    readonly side: AutoMovieCompilerSide;
  }

  /** What is asked for a bound. */
  export interface IOverProps extends Pick<
    IProps,
    "staging" | "schedule" | "motion"
  > {
    /** Number of the relation in the motion. */
    readonly relation: number;

    /** Seconds in which it is asked. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * The bound, newtons.
     *
     * @minimum 0
     */
    readonly most: number;
  }

  /** When a force passed its bound. */
  export interface IOver {
    /** The first second at which it is greater, or `null` when that was not seen. */
    readonly second: number | null;

    /** What is missing to know its force up to there, or `null`. */
    readonly missing: string | null;

    /**
     * The time before the crossing, or before the end of what was asked, in which no bound proves the force.
     *
     * An earlier and shorter crossing can lie in it between two readings. It is absent where a bound holds at
     * every second, and where something is missing.
     */
    readonly unproved?: IAutoMovieMotionInterval;
  }

  /** What one relation bears at the second. */
  export type Load =
    | ILoaded
    | IUnknown;

  /** The force of a relation is known. */
  export interface ILoaded extends AutoMovieKinematicsMassSupport.ILoad {
    readonly type: "loaded";
  }

  /** Nobody can tell the force of a relation. */
  export interface IUnknown {
    readonly type: "unknown";

    /** What is missing. */
    readonly missing: string;
  }

  /**
   * Prepare a relation-load reader for repeated timestamp queries on one motion.
   *
   * Builds the measurement context, bearing preparation, and collision-free occurrence index
   * once. For stationary motion with constant support on each phase, the reader selects
   * the corresponding prepared loads. Other movements retain instantaneous evaluation.
   *
   * With `"occurrences"`, retain only a fixed index of statements and resolved relation numbers.
   * The first active reading orders the statements. Each reading owns its bearing workspace.
   */
  export function prepare(props: IPrepareProps, reuse: "reader" | "occurrences" = "reader"): IReader {
    return prepareRelationLoads(props, reuse);
  }

  /**
   * Read the load of each relation of a motion at one second.
   *
   * It follows from the played movement of the bodies and the area of their contacts at that
   * second alone, so nothing of the rest of the motion is read. The force acts on the second frame
   * of the relation in world axes, with the moment about its point. Relations that bear one body
   * together share its load as {@link AutoMovieKinematicsMassSupport} does.
   *
   * @returns One entry for each relation of the motion, in their order. `null` for one that does
   *   not hold at the second or bears nothing. An unresolved active occurrence gives
   *   `unknown` with its address.
   */
  export function read(props: IProps): readonly (Load | null)[] {
    return readRelationLoads(props);
  }

  /**
   * Find the first second at which the whole force of a relation is greater than a bound.
   *
   * It is read on both sides of each interior motion cut, between cuts and at drawn
   * frames. A crossing is narrowed to the time tolerance or two adjacent representable
   * seconds. Between these readings the whole load is bounded from the curves of the motion, where the
   * relation alone bears it. The rest of the time is told as `unproved`.
   */
  export function over(props: IOverProps): IOver {
    return findLoadOver(props);
  }
}
