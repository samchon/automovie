/**
 * Places of nose, ears and eyes on a head, in distances between the centres of both eyes.
 *
 * `up` runs from the middle of the shoulders to the joint of the head in the T-pose,
 * `side` to the left eye, and `forward` is square to both.
 *
 * They serve a person whose head was not measured. They hold for one mesh, so they are an assumption: its eye joints
 * are 0.6155 apart at a height of 7.28415, the head joint is at (0, 6.97495, 0.16075), the
 * joints of the upper arms at (±1.67713, 5.24580, 0.14605), the tip of the nose, vertex
 * 297, at (0, 6.9090, 1.6807) and the middle of the left ear at (0.71758, 7.12353,
 * 0.54351), all in decimetres.
 *
 * @reference MakeHuman, `makehuman/data/3dobjs/base.obj`,
 *   `makehuman/data/rigs/default.mhskel` and
 *   `makehuman/data/targets/ears/l-ear-scale-incr.target` (CC0) at a8bc2d54,
 *   https://github.com/makehumancommunity/makehuman.
 */
export const KEYPOINT_FACE = {
  /** Distance between the eyes over that from the middle of the shoulders to the head joint. */
  spacing: 0.35594,
  /** Middle of the eyes from the head joint. */
  eyes: { up: 0.51732, forward: 1.75781 },
  /** Tip of the nose from the middle of the eyes. */
  nose: { side: 0, up: -0.60347, forward: 0.71247 },
  /** Left ear from the middle of the eyes. The right one lies on the other side. */
  ear: { side: 1.16585, up: -0.27064, forward: -1.13802 },
} as const;
