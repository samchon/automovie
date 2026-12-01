import type { IAutoMovieDesignAnalysisOutcomeNotRun } from "./IAutoMovieDesignAnalysisOutcomeNotRun";
import type { IAutoMovieDesignAnalysisOutcomeObserved } from "./IAutoMovieDesignAnalysisOutcomeObserved";
import type { IAutoMovieDesignAnalysisOutcomeUnsupported } from "./IAutoMovieDesignAnalysisOutcomeUnsupported";

/**
 * What one attempted reading of a frame actually produced.
 *
 * `observed` is the only outcome that carries readings. An analysis this host
 * cannot perform is `unsupported`, and one that was simply never executed is
 * `not-run`; both carry a reason and no candidates, so an absent reading is
 * never mistaken for a clean sheet.
 */
export type IAutoMovieDesignAnalysisOutcome =
  | IAutoMovieDesignAnalysisOutcomeObserved
  | IAutoMovieDesignAnalysisOutcomeUnsupported
  | IAutoMovieDesignAnalysisOutcomeNotRun;
