import type { IFoundTouch } from "./IFoundTouch";
import type { ILeg } from "./ILeg";
import type { ILegRead } from "./ILegRead";
import type { ILooseLeg } from "./ILooseLeg";
import type { ILooseRequest } from "./ILooseRequest";
import type { IMovement } from "./IMovement";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";

/** What is asked of whoever plays one leg. */
export interface ILegAsked extends ILegRead {
  /** The services of this compilation. */
  readonly passes: IPasses;

  /** What is finished and decided when the leg begins. */
  readonly leg: ILeg;

  /** What the rounds of earlier legs have found, in the numbers of this reading. */
  readonly state: IPassState;

  /** The legs before this one, from the first on, for a movement that has to be played through them. */
  readonly earlier: readonly ILegAsked.IEarlier[];

  /**
   * Tell where a movement goes on. It is asked each time that the seconds were set, before the first
   * step, because other seconds can concern other bodies.
   *
   * The answer is `null` for a world that nobody has played yet, such as one of a group that was
   * taken just now. It may not set off from the state of the declared movement. So it is played
   * through the earlier legs first and asked for again with `before`.
   */
  readonly open: (plan: ILegAsked.IPlan) => IOpenedLeg | null;

  /**
   * Tell what has touched before the leg in a world by its name, in the numbers of this reading, or
   * `null` where nobody has played it yet.
   */
  readonly touched: (world: string) => readonly IFoundTouch[] | null;

  /**
   * Tell the second at which the leg ends as far as is known, or infinity. It is asked behind each
   * step of the declared movement. A step that begins at that second or later needs no work.
   */
  readonly ends: (progress: ILegAsked.IProgress) => number;
}
export namespace ILegAsked {
  /** A movement whose seconds are set. */
  export interface IPlan {
    /** The name of the world by `worldName`, or `null` for the declared movement. */
    readonly world: string | null;

    /** Its times, with the tracks of the frames that it reads from other movements. */
    readonly timed: ITimed;

    /** Loose things that are run together in it. */
    readonly requests: readonly ILooseRequest[];

    /** The world as it was played through the earlier legs, where nobody had it before. */
    readonly before?: IWorld;
  }

  /** A leg that is over. */
  export interface IEarlier {
    /** What was decided when it began. */
    readonly leg: ILeg;

    /** Its times. */
    readonly timed: ITimed;
  }

  /** The declared movement as far as it is worked out. */
  export interface IProgress {
    /** Its times. */
    readonly timed: ITimed;

    /** The movement, with a place for each body at every second. */
    readonly movement: IMovement;

    /** Every request of the plan, with the runs that are done. */
    readonly loose: readonly ILooseLeg[];

    /** Numbers of the steps that need no more work. */
    readonly done: ReadonlySet<number>;
  }
}
