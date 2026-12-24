import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRollingLead } from "./IRollingLead";

/** A time in which the same relations roll one body. */
export interface IRollSection {
  /** Number of the body. */
  readonly body: number;

  /** The relations that hold. */
  readonly leads: readonly IRollingLead[];

  /** Point of the root about which it is turned, metres in its axes. */
  readonly pivot: IAutoMovieVector3;

  /** The frame in whose axes the root is shifted and turned, or `null` for the world. */
  readonly anchor: IAutoMovieResolvedFrameFixed | null;

  /** Turns that coordinates have in closed form, beside the state. */
  readonly steers: ReadonlyMap<number, IAutoMovieStagedCurve>;

  /** Rates with which coordinates run on that nothing leads any more, in their own units. */
  readonly runs: ReadonlyMap<number, number>;
}
