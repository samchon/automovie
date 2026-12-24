/**
 * Limbs between the 18 body keypoints, in the order in which they are drawn.
 *
 * The keypoints are 0 nose and 1 neck, then right and left: 2 and 5 shoulder, 3 and 6
 * elbow, 4 and 7 wrist, 8 and 11 hip, 9 and 12 knee, 10 and 13 ankle, 14 and 15 eye, 16
 * and 17 ear.
 *
 * @reference DWPose, `limbSeq` in `annotator/dwpose/util.py` (Apache-2.0),
 *   https://github.com/IDEA-Research/DWPose.
 */
export const KEYPOINT_LIMBS: readonly (readonly [from: number, to: number])[] = [
  [1, 2],
  [1, 5],
  [2, 3],
  [3, 4],
  [5, 6],
  [6, 7],
  [1, 8],
  [8, 9],
  [9, 10],
  [1, 11],
  [11, 12],
  [12, 13],
  [1, 0],
  [0, 14],
  [14, 16],
  [0, 15],
  [15, 17],
];
