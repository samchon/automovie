import type { IAutoMovieJointSumLimit } from "@automovie/interface";

/**
 * Limits that several joints of the canonical humanoid share.
 *
 * The trunk turns 45 degrees to one side in all. The chest turns 24.9 +/- 4.9
 * between its first level and the first lumbar one, and the lumbar levels 1.2
 * to 1.7 each. Two deviations above the chest's mean and ten degrees for the
 * loins make 45. Its joints' own ranges sum to ten degrees more, so that the upper
 * chest can take a part of the turn from the other two.
 *
 * @reference Fujimori et al. 2012, "Kinematics of the thoracic spine in trunk
 *   rotation", Spine 37(21):E1318. Fujii et al. 2007, "Kinematics of the lumbar
 *   spine in trunk rotation", Eur Spine J 16(11):1867-1874.
 */
export const DEFAULT_HUMANOID_SUM_LIMITS: readonly IAutoMovieJointSumLimit[] = [
  {
    of: [
      { bone: "spine", axis: "twist", weight: 1 },
      { bone: "chest", axis: "twist", weight: 1 },
      { bone: "upperChest", axis: "twist", weight: 1 },
    ],
    bounds: [{ at: 0, min: -45, max: 45 }],
  },
];
