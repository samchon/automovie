
import type { IRealizationProfile } from "./IRealizationProfile";
import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";

/** Skin-disabled realization props extended with an optional diagnostic profile. */
export interface IRealizeConstructionWithoutSkinProps
  extends IAutoMovieGeometryRealization.IWithoutSkinProps {
  /** Optional caller-owned diagnostic record; absent incurs zero timing overhead. */
  readonly profile?: IRealizationProfile;
}
