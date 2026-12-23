import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import type { IAutoMovieEvidenceDevelopmentProps } from "../development/IAutoMovieEvidenceDevelopmentProps";
import type { AutoMovieEvidenceProductionStage } from "../narrative/AutoMovieEvidenceProductionStage";
import type { IAutoMovieEvidenceNarrativeProps } from "../narrative/IAutoMovieEvidenceNarrativeProps";
import type { IAutoMovieEvidenceNoNarrativeProps } from "../narrative/IAutoMovieEvidenceNoNarrativeProps";

/** Selects engineering and optional production Evidence claim families. */
export interface IAutoMovieEvidenceConfigProps {
  /** Absolute project directory containing the production-owned contracts. */
  location: string;

  /**
   * Directory containing the production's `contracts/development` and
   * `contracts/story` reference files. Defaults to `docs` under `location`.
   * Supply an absolute path or one relative to `location` to share documents
   * across productions. Work and language files stay in `docs/contracts`.
   */
  skills?: string;

  /** Native claims appended to the engineering claims with their own roots. */
  claims?: IEvidenceClaim[];

  /**
   * Omit for engineering and standalone assets. Select a narrative route for
   * authored stages or use `mode: "none"` for a supplied screenplay.
   */
  narrative?:
    | IAutoMovieEvidenceNarrativeProps
    | IAutoMovieEvidenceNoNarrativeProps;

  /** Selects development claims for the commissioned production. */
  development?: IAutoMovieEvidenceDevelopmentProps;

  /**
   * Overrides research selection. A short defaults to selecting its studies
   * once a file exists beyond the index. Other routes default to disabled.
   * Setting `"disabled"` or `"complete"` keeps research checks inactive.
   */
  research?: AutoMovieEvidenceProductionStage;
}
