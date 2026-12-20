import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IRealizationProfile } from "./IRealizationProfile";

/** Skin-disabled realization props extended with an optional diagnostic profile. */
export interface IRealizeConstructionWithoutSkinProps
  extends IAutoMovieConstructionRealization.IWithoutSkinProps {
  /** Optional caller-owned diagnostic record; absent incurs zero timing overhead. */
  readonly profile?: IRealizationProfile;
}
