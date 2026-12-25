import type { IAutoMovieStagedState } from "@automovie/interface";

/** The bodies that a change begins, in the state in which they set out. */
export interface IReplaced {
  /** Number of the moment of the change. */
  readonly moment: number;

  /** These bodies alone. None of them is held yet. */
  readonly state: IAutoMovieStagedState;

  /** The number in `state` of each body of the staging, -1 for every body that does not begin here. */
  readonly bodies: Int32Array;
}
