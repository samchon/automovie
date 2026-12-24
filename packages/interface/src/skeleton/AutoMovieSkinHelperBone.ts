import type { AutoMovieBodyHelperBone } from "./AutoMovieBodyHelperBone";

/**
 * Helper joints beyond the humanoid bones.
 *
 * The limb twist helpers follow the MPFB2 `01`/`02` limb split and the VRM 1.0
 * `VRMC_node_constraint` roll constraint convention, so motions stay on the
 * 55-bone humanoid vocabulary while proximal limb skin distributes twist
 * without collapse; a skin declares them in `IAutoMovieMeshSkin.rollHelpers`.
 *
 * The face helpers move the tongue and the eyelids. The base of the tongue
 * slides with the jaw. On it rides a chain of root, body, blade and tip, whose
 * body and blade carry a dorsum, an underside or margins of their own. Each lid turns about its eye. A skeleton declares
 * them in `IAutoMovieSkeleton.helpers` and a pose moves them in
 * `IAutoMoviePose.helpers`, as it does the twist and corrective helpers of the
 * body ({@link AutoMovieBodyHelperBone}).
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export type AutoMovieSkinHelperBone =
  | AutoMovieBodyHelperBone
  | "leftUpperArmTwist"
  | "leftLowerArmTwist"
  | "leftUpperLegTwist"
  | "rightUpperArmTwist"
  | "rightLowerArmTwist"
  | "rightUpperLegTwist"
  | "tongueBase"
  | "tongueRoot"
  | "tongueBody"
  | "tongueBodyDorsum"
  | "leftTongueBodyMargin"
  | "rightTongueBodyMargin"
  | "tongueBlade"
  | "tongueBladeDorsum"
  | "tongueBladeUnderside"
  | "leftTongueBladeMargin"
  | "rightTongueBladeMargin"
  | "tongueTip"
  | "leftUpperLid"
  | "rightUpperLid"
  | "leftLowerLid"
  | "rightLowerLid";
