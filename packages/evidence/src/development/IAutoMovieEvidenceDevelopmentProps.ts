import type { AutoMovieEvidenceProductionStage } from "../narrative/AutoMovieEvidenceProductionStage";
import type { IAutoMovieEvidenceSource } from "./IAutoMovieEvidenceSource";

/**
 * Enables the development claims that the commissioned production uses.
 *
 * Stages set to `"evidence"` check declaration comments against the shared
 * `contracts/development` checklists. Omitted, `"disabled"`, and `"complete"`
 * stages keep their claims disabled, except when composition in `"evidence"`
 * automatically selects an omitted existing review catalog.
 */
export interface IAutoMovieEvidenceDevelopmentProps {
  /**
   * Checks entity declarations under `src/entities`. When a narrative route has
   * subject records, enabling entities or composition connects those records to
   * the entity types.
   */
  entities?: AutoMovieEvidenceProductionStage;

  /**
   * Checks behavior callables under `src/laws`, `src/interactions` and
   * `src/consequences`. Cite the study passage for a law informed by study.
   */
  behaviors?: AutoMovieEvidenceProductionStage;

  /**
   * Checks scene and film callables under `src/composition`. Scenes cite
   * screenplay sections and beats. Films cite the screenplay scene files they
   * order. The catalog has a separate claim.
   */
  composition?: AutoMovieEvidenceProductionStage;

  /**
   * Checks the review catalog's case and film callables. Enabling the stage
   * requires case sources, the catalog film and its acceptance record. Omission
   * selects an existing catalog when composition is enabled. Set `"disabled"`
   * or `"complete"` to override that default.
   */
  catalog?: AutoMovieEvidenceProductionStage;

  /**
   * Further kinds of source, each with its files, its checklists and the story
   * layers it cites. They are checked beside the named stages.
   */
  sources?: IAutoMovieEvidenceSource[];
}
