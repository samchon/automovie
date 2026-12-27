import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";
import type { IAutoMovieStagingOpponent } from "./IAutoMovieStagingOpponent";

/** What a solve found to stand against one statement at one second. */
export interface IAutoMovieStagingHeld {
  /** Number of the statement. */
  readonly statement: number;

  /** Second on the staging clock. */
  readonly second: number;

  /** The direction or coordinate of the answer, null for the whole, absent for an unscoped cause. */
  readonly part?: string | null;

  /** Positive lower bound proved for this part at this second, in its own unit. Absent without an individual proof. */
  readonly remains?: IAutoMovieQuantity;

  /** Whether it is proven that nothing better exists, or the nearest was taken. */
  readonly type: "impossible" | "nearest";

  /** Why, in one sentence. `null` for the nearest. */
  readonly reason: string | null;

  /** Stronger statements and limits, strongest first. */
  readonly against: readonly IAutoMovieStagingOpponent[];
}
