import type { AutoMovieAnalysisDomain } from "./AutoMovieAnalysisDomain";
import type { IAutoMovieAnalysisOutcome } from "./IAutoMovieAnalysisOutcome";
import type { IAutoMovieAnalysisSolver } from "./IAutoMovieAnalysisSolver";

/** Data and callback contracts shared by the SealAnalysisRun operations. */
export namespace IAutoMovieSealAnalysisRun {
  /**
   * Seal one run: digest the settings, check the contents, and digest the
   * record only once it validates.
   *
   * Throws on the first violation, naming the run id and path.
   */
  export interface IProps {
    /** Stable run identity; non-blank. */
    id: string;

    /** Domain the run answers for. */
    domain: AutoMovieAnalysisDomain;

    /** Open subject label; non-blank. */
    subject: string;

    /** Design revision read; non-blank. */
    inputRevision: string;

    /** Solver identity, kept by reference in the sealed run. */
    solver: IAutoMovieAnalysisSolver;

    /**
     * Canonical text of every setting that changes the result; the run stores
     * only its digest.
     */
    settings: string;

    /** Honest outcome, kept by reference in the sealed run. */
    outcome: IAutoMovieAnalysisOutcome;
  }
}
