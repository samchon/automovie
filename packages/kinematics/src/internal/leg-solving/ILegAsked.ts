import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";

import type { ILooseLeg } from "../loose-running/ILooseLeg";
import type { ILeg } from "./ILeg";
import type { ILegRead } from "./ILegRead";
import type { IMovement } from "./IMovement";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";

/** What is asked of whoever plays one leg. */
export interface ILegAsked extends ILegRead {
  /** The services of this compilation. */
  readonly passes: IPasses;

  /** What is finished and decided when the leg begins. */
  readonly leg: ILeg;

  /**
   * The rigs of all bodies as they are declared, where those of the reading bind as their ties do in this
   * leg. Absent, they are the same.
   */
  readonly rigs?: readonly IAutoMovieResolvedRig[];

  /** What the rounds of earlier legs have found, in the numbers of this reading. */
  readonly state: IPassState;

  /** Default riding supports resolved after choices and clocks in each leg (#8811). */
  readonly ridingSupports?: readonly IAutoMovieStagingRidingSupport[];

  /**
   * Tell where the movement goes on. It is asked each time that the seconds were set, before the first
   * step, because other seconds can concern other bodies.
   *
   * @param timed Its times, with the tracks of the frames that it reads from other movements and with
   *   the loose things that are run together.
   */
  readonly open: (timed: ITimed) => IOpenedLeg;

  /**
   * Tell the second at which the leg ends as far as is known, or infinity. It is asked behind each
   * step. A step that begins at that second or later needs no work.
   */
  readonly ends: (
    progress: ILegAsked.IProgress,
    finished?: Float64Array,
  ) => number;
}
export namespace ILegAsked {
  /** The movement as far as it is worked out. */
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
