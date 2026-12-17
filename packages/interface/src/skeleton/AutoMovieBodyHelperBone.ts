/**
 * Body helper joints, NVIDIA SOMA-X's four procedural twist joints on each
 * limb segment, numbered from the segment's start; a skeleton declares them in
 * `IAutoMovieSkeleton.helpers`.
 *
 * Reference: NVIDIA SOMA-X (01ab5b5), `assets/SOMA_procedural_transforms.json`,
 * the `segments[].twist_joints` of the arm, forearm, leg and shin.
 */
export type AutoMovieBodyHelperBone =
  `${"left" | "right"}${"UpperArm" | "LowerArm" | "UpperLeg" | "LowerLeg"}Twist${1 | 2 | 3 | 4}`;
