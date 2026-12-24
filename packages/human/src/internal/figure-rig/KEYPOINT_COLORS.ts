import type { IAutoMovieLandmarkSet } from "@automovie/interface";

/**
 * Colours of the 18 body keypoints. Limb `i` has the colour `i` as well.
 *
 * @reference DWPose, `annotator/dwpose/util.py` (Apache-2.0),
 *   https://github.com/IDEA-Research/DWPose.
 */
export const KEYPOINT_COLORS: readonly IAutoMovieLandmarkSet.IColor[] = [
  [1, 0, 0],
  [1, 85 / 255, 0],
  [1, 170 / 255, 0],
  [1, 1, 0],
  [170 / 255, 1, 0],
  [85 / 255, 1, 0],
  [0, 1, 0],
  [0, 1, 85 / 255],
  [0, 1, 170 / 255],
  [0, 1, 1],
  [0, 170 / 255, 1],
  [0, 85 / 255, 1],
  [0, 0, 1],
  [85 / 255, 0, 1],
  [170 / 255, 0, 1],
  [1, 0, 1],
  [1, 0, 170 / 255],
  [1, 0, 85 / 255],
];
