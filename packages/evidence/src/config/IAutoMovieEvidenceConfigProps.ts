import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import type { IAutoMovieEvidenceDevelopmentProps } from "../development/IAutoMovieEvidenceDevelopmentProps";
import type { AutoMovieEvidenceProductionStage } from "../narrative/AutoMovieEvidenceProductionStage";
import type { IAutoMovieEvidenceLayersProps } from "../narrative/IAutoMovieEvidenceLayersProps";
import type { IAutoMovieEvidenceNarrativeProps } from "../narrative/IAutoMovieEvidenceNarrativeProps";
import type { IAutoMovieEvidenceNoNarrativeProps } from "../narrative/IAutoMovieEvidenceNoNarrativeProps";

/** Selects the engineering, story and production claims to check. */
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

  /**
   * Checks exported source and test declarations against the
   * `contracts/development` checklists. Defaults to `"evidence"`. Disable it in
   * a production that keeps no such checklists.
   */
  engineering?: AutoMovieEvidenceProductionStage;

  /** Native claims appended to the engineering claims with their own roots. */
  claims?: IEvidenceClaim[];

  /**
   * Omit for engineering and standalone assets. Use
   * `mode: "layers"` to describe the story's layers, the `short` or `long`
   * route for its fixed set of them, or `mode: "none"` for a supplied
   * screenplay.
   */
  narrative?:
    | IAutoMovieEvidenceLayersProps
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

  /**
   * Requires an explicit `satisfied: true` verdict on every positive
   * acknowledgement across the assembled story, screenplay, engineering,
   * development and research references. Defaults to `false` to preserve older
   * production configurations.
   */
  requireSatisfied?: boolean;
}
