import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";

/** One compared number of a statement at one second. */
export interface ISampledRow extends Omit<
  AutoMovieKinematicsStatementMeasuring.IRow,
  "rate"
> {
  /** Change of its value per second, or `null` when that is unknown. */
  readonly change: number | null;

  /** Change of its least value per second. */
  readonly leastRate: number;

  /** Change of its greatest value per second. */
  readonly mostRate: number;
}
