
import type { IRealizationProfile } from "./IRealizationProfile";
import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";

/** Skin-enabled realization props extended with an optional diagnostic profile. */
export interface IRealizeConstructionWithSkinProps
  extends IAutoMovieGeometryRealization.IWithSkinProps {
  /** Optional caller-owned diagnostic record; absent incurs zero timing overhead. */
  readonly profile?: IRealizationProfile;
}
