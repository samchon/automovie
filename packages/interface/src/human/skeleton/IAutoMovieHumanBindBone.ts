import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieResolveHumanoidRingModules } from "../../pose/IAutoMovieResolveHumanoidRingModules";

/** One bone at rest. */
export interface IAutoMovieHumanBindBone {
  /** Bone id. */
  bone: string;

  /** Parent bone, or null for the root. */
  parent: string | null;

  /**
   * Joint centre at the achieved bind, metres in Human registered coordinates
   * (+X forward, +Y up, +Z anatomical left).
   */
  position: AutoMovieVector3Tuple;

  /**
   * End of a leaf bone's drawn segment in registered bind coordinates, metres;
   * null when child joints terminate its drawn segments.
   */
  tip: AutoMovieVector3Tuple | null;

  /** Skin girth radius of the segment leaving the joint, metres. */
  radius: number;

  /** Horizontal trunk section shared by the polygon and its collision hulls. */
  section?: IAutoMovieResolveHumanoidRingModules.ISection;
  /** Radius at the hand's wrist joint in metres. */
  wristRadius?: number;

  /** A point on the longitudinal heel plane of a foot joint, in bind metres. */
  heel?: AutoMovieVector3Tuple;
}
