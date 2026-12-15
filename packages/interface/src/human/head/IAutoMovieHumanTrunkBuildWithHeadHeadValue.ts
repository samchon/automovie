import type { IAutoMovieViewPart } from "../../construction/chart/IAutoMovieViewPart";
import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/** The `IWithHeadHead`. */
export interface IAutoMovieHumanTrunkBuildWithHeadHeadValue {
  /**
   * Geometric part with its original axis and section laws; its declared
   * source frame and units apply.
   */
  part: Pick<IAutoMovieViewPart, "axis" | "stations">;
  /** Head crown in the registered source frame, calibration millimetres. */
  crown: AutoMovieVector3Tuple;
}
