import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import type { AutoMovieEvidenceNarrativeScope } from "../../narrative/AutoMovieEvidenceNarrativeScope";
import type { IAutoMovieEvidenceProductionConstruction } from "../../narrative/IAutoMovieEvidenceProductionConstruction";

/**
 * Selects narrative claim families, their stages and additional native claims.
 */
export interface IProductionConfigProps {
  /**
   * Chooses four-layer long work, short brief plus screenplay, or standalone
   * assets.
   */
  mode: "long" | "short" | "asset";

  /**
   * Engineering duties participate globally without a narrative parent.
   */
  supportClaims?: IEvidenceClaim[];

  /**
   * Points to the production package.
   *
   * Use its absolute directory so package and shared files resolve correctly.
   */
  location: string;

  /**
   * Optional reference directory containing `contracts/story`. Defaults to
   * the production's `docs`. Work and language files remain local.
   */
  skills?: string;

  /**
   * Selects the complete work or one exact first-part pilot slice.
   */
  narrativeScope: AutoMovieEvidenceNarrativeScope;

  /**
   * Selects each layer's construction claims and actual parent references.
   *
   * It owns what the layer says: the principles each unit answers for itself
   * and the population duties the layer's own material settles.
   */
  construction: IAutoMovieEvidenceProductionConstruction;

  /**
   * Adds claims used only by this production.
   *
   * They follow the shared claims and do not replace them.
   */
  claims?: IEvidenceClaim[];
}
