
import type { IRealizationProfile } from "./IRealizationProfile";
import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";

/** Realization props extended with an optional opt-in diagnostic profile. */
export interface IRealizeConstructionProps
  extends IAutoMovieGeometryRealization.IProps {
  /** Optional caller-owned diagnostic record; absent incurs zero timing overhead. */
  readonly profile?: IRealizationProfile;
}
