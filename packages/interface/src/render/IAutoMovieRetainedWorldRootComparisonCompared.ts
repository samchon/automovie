import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieRetainedWorldRootComparison } from "./IAutoMovieRetainedWorldRootComparison";

/** The world-metre displacement between two admitted root samples. */
export interface IAutoMovieRetainedWorldRootComparisonCompared {
  /** Both sides were admitted and compared. */
  readonly success: true;

  /** The correspondence that paired the cells. */
  readonly match: IAutoMovieRetainedWorldRootComparison.IMatch["type"];

  /** Displacement is in world metres; no body-local rotation is applied. */
  readonly basis: "world-metres";

  /** Current root minus earlier root, world metres. */
  readonly displacement: IAutoMovieVector3;

  /** Length of the displacement, metres. */
  readonly distance: number;

  /**
   * Each cell's phase in its declared interval under phase matching. The two
   * differ by at most half a native frame of the later interval.
   */
  readonly phase?: IAutoMovieRetainedWorldRootComparison.IComparedPhase;

  /** Whether both stills share one exact recorded projection. */
  readonly projection: "same" | "different" | "unavailable";

  /** The earlier admitted witness. */
  readonly earlier: IAutoMovieRetainedWorldRootComparison.IWitness;

  /** The later admitted witness. */
  readonly current: IAutoMovieRetainedWorldRootComparison.IWitness;
}
