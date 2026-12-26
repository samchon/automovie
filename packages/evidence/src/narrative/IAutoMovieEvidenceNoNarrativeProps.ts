import type { IEvidenceClaim } from "@wrtnlabs/evidence";

/** Selects native claims for a screenplay supplied directly to production. */
export interface IAutoMovieEvidenceNoNarrativeProps {
  /**
   * Skips narrative layer checks. Enabled composition checks account for
   * top-level `docs/instructions/*.md` files when that directory is present.
   */
  mode: "none";

  /**
   * Keeps a supplied screenplay verbatim. Scene compositions tag whole scene
   * files. The film claim verifies scene-file coverage.
   */
  screenplay?: "fixed";

  /** Leaves narrative scope absent because this route authors no layers. */
  scope?: never;

  /** Adds native claims after the engineering and development claims. */
  claims?: IEvidenceClaim[];
}
