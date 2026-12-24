import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedLoose,
} from "@automovie/interface";
import type { AutoMoviePhysicsInfluenceMeasuring, AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

/**
 * The movement of one request of loose things from one second to a later one.
 *
 * Numbers of statements and bodies are those of the reading that it was run with.
 */
export interface ILooseRun {
  /** Its seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** Curves of free roots and of loose joints. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** Stored states of the loose parts by body, as the writer of the motion takes them. */
  readonly loose: readonly ILooseRun.IStored[];

  /** What the bodies that lead receive from what they lead. */
  readonly loads: readonly AutoMoviePhysicsInfluenceMeasuring.IApplied[];

  /** Impacts and holds that let go, in order of time. */
  readonly events: readonly AutoMoviePhysicsLooseSimulation.IEvent[];

  /** The state at the end, from which a later run goes on. It means nothing to anybody else. */
  readonly end: readonly AutoMoviePhysicsLooseSimulation.IState[];

  /**
   * What the memories in `end` belong to: the parts, holds and solids of the run in their order.
   * A run with others begins without these memories.
   */
  readonly fits: string;

  /**
   * Keys of `addressKey` of the relations that have let go so far, also in the runs before. They
   * do not hold again.
   */
  readonly parted: readonly string[];
}
export namespace ILooseRun {
  /** The loose parts of one body. */
  export interface IStored {
    /** Number of the body. */
    readonly body: number;

    /** Their states. */
    readonly parts: readonly IAutoMovieStagedLoose[];
  }
}
