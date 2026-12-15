import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/** The `IDigitStart`. */
export interface IAutoMovieHumanHandDigitLawDigitStartValue {
  /** Digit's root centre in the registered frame, millimetres. */
  centre: AutoMovieVector3Tuple;
  /** Root half breadth in the digit's section chart, millimetres. */
  width: number;
  /** Root half depth in the digit's section chart, millimetres. */
  depth: number;
}
