import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingBound,
} from "@automovie/interface";

import type { IMeasureBounds } from "./IMeasureBounds";
import type { IMeasurePredicate } from "./IMeasurePredicate";
import type { IMeasureReader } from "./IMeasureReader";

/** Everything that one statement measures. */
export interface IStatementMeasures {
  /** Its measures in the order in which its declaration lists them, an inner one behind its outer one. */
  readonly readers: readonly IMeasureReader[];

  /** Its predicate, or `null` when it states none. */
  readonly predicate: IMeasurePredicate | null;

  /** What a goal wants of its first measure, or `null` for any other statement. */
  readonly aim: IMeasureAim | null;
}

/** The wanted values of a measure. */
interface IMeasureAim extends IMeasureBounds {
  /** The same bounds as they were declared. */
  readonly stated: AutoMovieResolvedNumbers<IAutoMovieStagingBound>;

  /** The stated tolerance, or `null` where that of the staging counts. */
  readonly tolerance: number | null;
}
