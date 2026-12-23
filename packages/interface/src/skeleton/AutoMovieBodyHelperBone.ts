/**
 * Body helper joints, NVIDIA SOMA-X's four procedural twist joints on each
 * limb segment, numbered from the segment's start; a skeleton declares them in
 * `IAutoMovieSkeleton.helpers`.
 *
 * Reference: NVIDIA SOMA-X (01ab5b5), `assets/SOMA_procedural_transforms.json`,
 * the `segments[].twist_joints` of the arm, forearm, leg and shin.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export type AutoMovieBodyHelperBone =
  `${"left" | "right"}${"UpperArm" | "LowerArm" | "UpperLeg" | "LowerLeg"}Twist${1 | 2 | 3 | 4}`;
