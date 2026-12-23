import type { IAutoMovieStagingOpponent } from "./IAutoMovieStagingOpponent";

/** What a solve found to stand against one statement at one second. */
export interface IAutoMovieStagingHeld {
  /** Number of the statement. */
  readonly statement: number;

  /** Second. */
  readonly second: number;

  /** Whether it is proven that nothing better exists, or the nearest was taken. */
  readonly type: "impossible" | "nearest";

  /** Why, in one sentence. `null` for the nearest. */
  readonly reason: string | null;

  /** Stronger statements and limits, strongest first. */
  readonly against: readonly IAutoMovieStagingOpponent[];
}
