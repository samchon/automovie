import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IPairLaw } from "../staging-reporting/IPairLaw";
import type { IPairMeeting } from "../staging-reporting/IPairMeeting";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
import type { ITouch } from "../staging-reporting/ITouch";
import type { IUnitShapes } from "../staging-reporting/IUnitShapes";
import type { IPairGround } from "./IPairGround";

/** What all pairs of a motion have to keep, and when that changes. */
export interface IPairTable {
  /** All units of solids, in the order of the bodies. */
  readonly all: readonly ISolidUnit[];

  /** Their solids as a distance needs them, each unit prepared once. */
  readonly shapes: IUnitShapes;

  /** Whether each body ever moves. */
  readonly moves: readonly boolean[];

  /** The meetings that happen. */
  readonly meetings: readonly IPairMeeting[];

  /** The links that may touch each other. */
  readonly touches: readonly ITouch[];

  /** The time of the motion, cut wherever a pair may have to keep something else. */
  readonly times: readonly IAutoMovieMotionInterval[];

  /** What holds in one of these times. Times in which the same holds have the same one. */
  readonly during: (time: IAutoMovieMotionInterval) => IPairTable.IDuring;

  /** List the pairs of whole links for one of these, where some bodies move. */
  readonly pairsOf: IPairGround["pairsOf"];
}
export namespace IPairTable {
  /** The table over a time in which it does not change. */
  export interface IDuring {
    /** Numbers of the bodies that exist. */
    readonly present: readonly number[];

    /** Their units. */
    readonly units: readonly ISolidUnit[];

    /**
     * Prepare the other unit numbers that can have a measured gap with a given unit.
     * Absent when rules outside the meetings also apply. The report still asks about
     * missing laws and passages, so it needs the full table.
     */
    readonly candidates?: () => (unit: number) => readonly number[];

    /**
     * What two units have to keep, the first one not behind the second: `null` for no pair, and the
     * name of what is missing where nobody states it.
     */
    readonly lawOf: (a: ISolidUnit, b: ISolidUnit) => IPairLaw | string | null;
  }
}
