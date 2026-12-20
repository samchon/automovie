import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IRealizationProfile } from "./IRealizationProfile";

/** Skin-enabled realization props extended with an optional diagnostic profile. */
export interface IRealizeConstructionWithSkinProps
  extends IAutoMovieConstructionRealization.IWithSkinProps {
  /** Optional caller-owned diagnostic record; absent incurs zero timing overhead. */
  readonly profile?: IRealizationProfile;
}
