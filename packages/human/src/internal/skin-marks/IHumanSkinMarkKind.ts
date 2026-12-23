import type { IAutoMovieHumanSkinSites } from "@automovie/interface";

import type { IHumanSkinMarkField } from "./IHumanSkinMarkField";
import type { IHumanSkinPigmentChange } from "./IHumanSkinPigmentChange";

/** What one kind of mark is, apart from what an author asks of it. */
export interface IHumanSkinMarkKind
  extends Pick<
    IHumanSkinMarkField,
    "diameterMm" | "irregularity" | "population" | "relief" | "softness" | "spread" | "stream" | "variation"
  > {
  /**
   * Diameter as its first mark arrives over the diameter at the full amount. Between
   * them the marks spread in proportion to the amount, and a further mark comes in
   * by growing from a point. Omitted, 1, and a mark comes in by its depth.
   */
  readonly onset?: number;

  /** Its full change of the skin's pigments. */
  readonly pigment: IHumanSkinPigmentChange;

  /** Its usual places. */
  readonly sites: IAutoMovieHumanSkinSites;
}
