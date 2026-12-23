import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import type { IAutoMovieEvidenceLayer } from "./IAutoMovieEvidenceLayer";

/** Selects a story whose layers the production describes itself. */
export interface IAutoMovieEvidenceLayersProps {
  /**
   * Checks the listed layers. Citations and checklist answers stand in the
   * authored files, in comments under the heading they belong to, and name the
   * cited file from the production's folder.
   */
  mode: "layers";

  /** The story's layers. Their order is the order of work. */
  layers: IAutoMovieEvidenceLayer[];

  /** Leaves the scope absent. Narrow a layer's `files` to check a pilot. */
  scope?: never;

  /** Adds native claims after those of the layers. */
  claims?: IEvidenceClaim[];
}
