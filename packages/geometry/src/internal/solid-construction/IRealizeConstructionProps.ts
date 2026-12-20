import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IRealizationProfile } from "./IRealizationProfile";

/** Realization props extended with an optional opt-in diagnostic profile. */
export interface IRealizeConstructionProps
  extends IAutoMovieConstructionRealization.IProps {
  /** Optional caller-owned diagnostic record; absent incurs zero timing overhead. */
  readonly profile?: IRealizationProfile;
}
