import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";

/**
 * An earlier untagged bone point, accepted as legacy input.
 *
 * It is read as `IAutoMovieHumanForceSiteBonePoint`, the current form.
 */
export interface IAutoMovieHumanForceSiteLegacyBonePoint {
  /** Absent: the supplied `bone` and `point` identify the variant. */
  type?: never;

  /** The humanoid bone whose local frame holds the point. */
  bone: AutoMovieHumanoidBone;

  /** The application point in the bone's local frame, in metres. */
  point: IAutoMovieVector3;

  /** Never present: a bone-point site names no region. */
  region?: never;
}
