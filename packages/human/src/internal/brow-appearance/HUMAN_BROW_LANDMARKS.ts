/**
 * Eye corners and canonical brow proportions of an average face, seen from the front.
 *
 * Each pair holds the distance from the midline and the height, centimetres. The
 * face is symmetric, so one side serves both.
 *
 * The eye corners keep the canonical MediaPipe inter-canthal scale, while the five
 * brow stations follow clinical periorbital aesthetics (Westmore 1983; Farkas 1994;
 * Park et al. 2017): medial head aligned near the medial canthus/ala, lateral-third
 * arch peaking at 75% across the eye (above the lateral limbus), and an uplifted
 * lateral tail terminating 1 mm above the medial head level without drooping.
 *
 * @reference [MediaPipe](https://github.com/google-ai-edge/mediapipe): canonical eye
 *   canthus scale (landmarks 133 and 33)
 * @reference Westmore (1983), "Facial cosmetics in conjunction with surgery",
 *   Aesthetic Plastic Surgery; Farkas (1994), "Anthropometry of the Head and Face"
 */
export const HUMAN_BROW_LANDMARKS: {
  /** Corners of the eye, the inner one first: 133 and 33. */
  readonly canthi: readonly [inner: ILandmark, outer: ILandmark];

  /**
   * Lower and upper edge of the canonical female brow at five stations,
   * the nose end first: medial head, inner body, lateral-third arch peak
   * (75% across eye), outer descent, and uplifted lateral tail.
   */
  readonly edges: readonly (readonly [lower: ILandmark, upper: ILandmark])[];
} = {
  canthi: [
    [1.856432, 2.585245],
    [4.445859, 2.663991],
  ],
  edges: [
    [
      [1.46, 3.755],
      [1.54, 4.605],
    ],
    [
      [2.64, 4.015],
      [2.72, 4.745],
    ],
    [
      [3.76, 4.275],
      [3.84, 4.885],
    ],
    [
      [4.58, 4.225],
      [4.66, 4.675],
    ],
    [
      [5.27, 4.130],
      [5.33, 4.430],
    ],
  ],
};

type ILandmark = readonly [lateral: number, height: number];
