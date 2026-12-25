import type { IAutoMovieLandmarkSet } from "@automovie/interface";

/**
 * The two toe keypoints that the picture of the whole body adds, each with the body
 * keypoint of its ankle.
 *
 * @reference [Wan2.2](https://github.com/Wan-Video/Wan2.2): how its preprocessing splits
 *   and draws the keypoints of a pose
 */
export const KEYPOINT_TOES: readonly {
  readonly side: "left" | "right";
  readonly ankle: number;
  readonly limb: IAutoMovieLandmarkSet.IColor;
  readonly disc: IAutoMovieLandmarkSet.IColor;
}[] = [
  {
    side: "left",
    ankle: 13,
    limb: [1, 0, 85 / 255],
    disc: [200 / 255, 200 / 255, 0],
  },
  {
    side: "right",
    ankle: 10,
    limb: [200 / 255, 200 / 255, 0],
    disc: [100 / 255, 100 / 255, 0],
  },
];
