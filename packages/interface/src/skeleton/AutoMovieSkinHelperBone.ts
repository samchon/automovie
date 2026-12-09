/**
 * Roll-constrained limb twist helper joints derived from humanoid bones.
 *
 * Follows the MPFB2 `01`/`02` limb split and VRM 1.0 `VRMC_node_constraint`
 * roll constraint convention so motions stay on the 55-bone humanoid
 * vocabulary while proximal limb skin distributes twist without collapse.
 */
export type AutoMovieSkinHelperBone =
  | "leftUpperArmTwist"
  | "leftLowerArmTwist"
  | "leftUpperLegTwist"
  | "rightUpperArmTwist"
  | "rightLowerArmTwist"
  | "rightUpperLegTwist";
