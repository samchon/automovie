import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieHumanForceSiteBonePoint } from "./IAutoMovieHumanForceSiteBonePoint";
import type { IAutoMovieHumanForceSiteLegacyBonePoint } from "./IAutoMovieHumanForceSiteLegacyBonePoint";
import type { IAutoMovieHumanForceSiteRegion } from "./IAutoMovieHumanForceSiteRegion";

/**
 * A force application site on a person: a humanoid surface region or a point in
 * a named bone's local frame, measured in metres.
 */
export type IAutoMovieHumanForceSite =
  | IAutoMovieHumanForceSiteRegion
  | IAutoMovieHumanForceSiteBonePoint;

/** The authored forms of a force site. */
export namespace IAutoMovieHumanForceSite {
  /**
   * A force site as authored: tagged, a bare region name, or an earlier
   * untagged bone point.
   *
   * A bare region name is read as `{ type: "region", region }` and an untagged
   * bone point as `{ type: "bone", bone, point }`.
   */
  export type Input =
    | IAutoMovieHumanForceSite
    | AutoMovieHumanoidRegion
    | IAutoMovieHumanForceSiteLegacyBonePoint;
}
