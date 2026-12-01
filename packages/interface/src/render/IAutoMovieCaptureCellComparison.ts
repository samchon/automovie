import type { IAutoMovieCaptureCellComparisonDifference } from "./IAutoMovieCaptureCellComparisonDifference";
import type { IAutoMovieCaptureCellComparisonSideBySide } from "./IAutoMovieCaptureCellComparisonSideBySide";
import type { IAutoMovieCaptureCellComparisonUnmatched } from "./IAutoMovieCaptureCellComparisonUnmatched";

/**
 * One cell of either capture: paired with its counterpart, or unmatched with
 * the cause.
 *
 * Only pairs whose stills identify the same backend carry numerical pixel
 * differences. Different or unstated backends produce side-by-side outcomes;
 * unmatched outcomes preserve the cause rather than imply equality.
 */
export type IAutoMovieCaptureCellComparison =
  | IAutoMovieCaptureCellComparisonDifference
  | IAutoMovieCaptureCellComparisonSideBySide
  | IAutoMovieCaptureCellComparisonUnmatched;
