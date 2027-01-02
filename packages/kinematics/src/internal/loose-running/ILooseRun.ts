import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedLoose,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { IPasses } from "../leg-solving/IPasses";

/**
 * The movement of one request of loose things from one second to a later one.
 *
 * Numbers of statements and bodies are those of the reading that it was run with.
 */
export interface ILooseRun {
  /** Its seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** What was found while playing this interval. Kept only if this run is used. */
  readonly findings?: readonly IPasses.IFinding[];

  /** Curves of free roots and of loose joints. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** Stored states of the loose parts by body, as the writer of the motion takes them. */
  readonly loose: readonly ILooseRun.IStored[];

  /** Declared loose parts for which a simulation returned a state. */
  readonly simulated?: readonly ILooseRun.ISimulated[];

  /** What the bodies that lead receive from what they lead. */
  readonly loads: readonly AutoMoviePhysicsLooseSimulation.ILoad[];

  /** Impacts and holds that let go, in order of time. */
  readonly events: readonly AutoMoviePhysicsLooseSimulation.IEvent[];

  /** Closed loops of joints that let go in it, for good. Absent, none did. */
  readonly opened?: readonly AutoMovieKinematicsMotionWriting.IOpened[];

  /** The state at the end, from which a later run goes on. It means nothing to anybody else. */
  readonly end: readonly AutoMoviePhysicsLooseSimulation.IState[];

  /**
   * What the memories in `end` belong to: the parts, holds and solids of the run in their order.
   * A run with others begins without these memories.
   */
  readonly fits: string;

  /** A fitted support expired at the end of this successful simulation. */
  readonly releasedSupportAt?: number;

  /**
   * Keys of `addressKey` of the relations that have let go so far, also in the runs before. They
   * do not hold again.
   */
  readonly parted: readonly string[];

  /** What the relations hold that keep a value from their begin, also those of the runs before. */
  readonly kept: readonly ILooseRun.IKept[];
}
export namespace ILooseRun {
  /** One part as it was numbered in the reading of the staging. */
  export interface ISimulated {
    /** Number of its body. */
    readonly body: number;

    /** Id of the loose part in its rig. */
    readonly part: string;

    /** Seconds kept from the simulation. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** The six numbers between the frames of a relation when it began. */
  export interface IKept {
    /** Key of `addressKey` of the relation. */
    readonly key: string;

    /** Metres, then degrees. */
    readonly six: Float64Array;
  }

  /** The loose parts of one body. */
  export interface IStored {
    /** Number of the body. */
    readonly body: number;

    /** Their states. */
    readonly parts: readonly IAutoMovieStagedLoose[];
  }
}
