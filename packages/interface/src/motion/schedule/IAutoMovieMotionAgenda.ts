import type { IAutoMovieMotionInterval } from "./IAutoMovieMotionInterval";

/**
 * The background actors of a scene, each with an ordered list of jobs, and the
 * stations they reserve.
 *
 * Places are named: a station's `id` is the place it stands at, and a patrol
 * names the places it loops through. Times are film seconds. Actor identity is
 * the subject id, so an actor is the same person with the same jobs on either
 * side of a cut.
 *
 * @todo Waits for the engine to report the begin, end and impact of any
 *   constraint. Then a declaration with its arguments, or a schedule over
 *   resources, replaces this type.
 */
export interface IAutoMovieMotionAgenda {
  /** The stations jobs reserve. Ids are unique. */
  readonly stations: readonly IAutoMovieMotionAgenda.IStation[];

  /** The actors. Subject ids are unique. */
  readonly actors: readonly IAutoMovieMotionAgenda.IActor[];

  /**
   * The station each carried object stands at before any carry, by object id.
   * Every carried object is listed; an empty record carries nothing.
   */
  readonly objects: Readonly<Record<string, string>>;
}

/** Parts of {@link IAutoMovieMotionAgenda}. */
export namespace IAutoMovieMotionAgenda {
  /** A place that serves a bounded number of actors while it is open. */
  export interface IStation {
    /** The station's id, also the name of the place it stands at. */
    readonly id: string;

    /**
     * How many actors it serves at once.
     *
     * @type uint
     * @minimum 1
     */
    readonly capacity: number;

    /**
     * When it is open, film seconds, half-open, ascending and disjoint. A
     * reservation lies wholly inside one of them. An empty list never opens.
     */
    readonly open: readonly IAutoMovieMotionInterval[];
  }

  /** One actor and its jobs. */
  export interface IActor {
    /** The subject id of the actor. */
    readonly subject: string;

    /** The place the actor stands at `start`. */
    readonly from: string;

    /** The film second its first job may begin. */
    readonly start: number;

    /** Its jobs, done in this order. */
    readonly jobs: readonly IJob[];
  }

  /** One job of an actor. */
  export type IJob = IPatrol | IVisit | IQueue | ICarry | IWork;

  /** Walk a loop of places a finite number of times, ending where it began. */
  export interface IPatrol {
    /** Patrol discriminant. */
    readonly type: "patrol";

    /**
     * The places of the loop, in walking order. The loop starts by walking from
     * the actor's place to the first, and each round returns to the first.
     *
     * @minItems 2
     */
    readonly route: readonly string[];

    /**
     * Rounds walked.
     *
     * @type uint
     * @minimum 1
     */
    readonly repetitions: number;
  }

  /** Walk to a station, wait for a place in it, and stay there a while. */
  export interface IVisit {
    /** Visit discriminant. */
    readonly type: "visit";

    /** The station's id. */
    readonly station: string;

    /**
     * Seconds served there, positive.
     *
     * @exclusiveMinimum 0
     */
    readonly dwell: number;
  }

  /**
   * Walk to a station, wait in its line and be served there a while, as a
   * visit is. The plan publishes the station's releases, the seconds each
   * served actor leaves the head of the line, as a cue track a staged
   * `IAutoMovieMotionHumanQueueAdvance` names.
   */
  export interface IQueue {
    /** Queue discriminant. */
    readonly type: "queue";

    /** The station's id. */
    readonly station: string;

    /**
     * Seconds served there, positive.
     *
     * @exclusiveMinimum 0
     */
    readonly dwell: number;
  }

  /**
   * Take an object at one station and give it up at another. The actor owns
   * the object from the start of the take until the end of the give.
   */
  export interface ICarry {
    /** Carry discriminant. */
    readonly type: "carry";

    /** The object's id. */
    readonly object: string;

    /** The station the object is taken at. */
    readonly from: string;

    /** The station the object is given up at. */
    readonly to: string;

    /**
     * Seconds served at each station to take or give it up, positive.
     *
     * @exclusiveMinimum 0
     */
    readonly dwell: number;
  }

  /** Walk to a station and work there through a finite number of cycles. */
  export interface IWork {
    /** Work discriminant. */
    readonly type: "work";

    /** The station's id. */
    readonly station: string;

    /**
     * Seconds of one cycle, positive.
     *
     * @exclusiveMinimum 0
     */
    readonly cycle: number;

    /**
     * Cycles worked, back to back in one reservation.
     *
     * @type uint
     * @minimum 1
     */
    readonly repetitions: number;
  }
}
