import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

import type { IPoseRow } from "./IPoseRow";

/** What holds a finished pose where it is. */
export interface IPoseHold {
  /** Rows that are equations or stand at a bound. */
  readonly rows: readonly IPoseHold.IHeldRow[];

  /** Side of each unknown that stands at a bound and presses on it, else 0. */
  readonly pressed: Int8Array;

  /** Whether each unknown stands at its least value, without a word about pressing. */
  readonly atLeast: Uint8Array;

  /** Whether each unknown stands at its greatest value. */
  readonly atMost: Uint8Array;
}
export namespace IPoseHold {
  /** One row. */
  export interface IHeldRow {
    /** The row of a state, or `null` for a limit that joins several unknowns. */
    readonly row: IPoseRow | null;

    /** The limit, where one stands behind it. */
    readonly limit: IAutoMovieStagingOpponentLimit | null;

    /** Its change with each unknown. */
    readonly change: Float64Array;

    /** 0 for an equation, 1 at its greatest and -1 at its least value. */
    readonly side: -1 | 0 | 1;

    /** Whether it holds the pose back. An equation always counts. */
    readonly presses: boolean;

    /** Its pull at half the slope of the cost. */
    readonly load: number;
  }
}
