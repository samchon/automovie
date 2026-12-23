import type { IAutoMovieHumanSkinSites } from "@automovie/interface";

import type { IHumanSkinMarkField } from "./IHumanSkinMarkField";
import type { IHumanSkinPigmentChange } from "./IHumanSkinPigmentChange";

/** What one kind of mark is, apart from what an author asks of it. */
export interface IHumanSkinMarkKind
  extends Pick<
    IHumanSkinMarkField,
    "diameterMm" | "irregularity" | "population" | "relief" | "softness" | "spread" | "stream" | "variation"
  > {
  /** Its full change of the skin's pigments. */
  readonly pigment: IHumanSkinPigmentChange;

  /** Its usual places. */
  readonly sites: IAutoMovieHumanSkinSites;
}
