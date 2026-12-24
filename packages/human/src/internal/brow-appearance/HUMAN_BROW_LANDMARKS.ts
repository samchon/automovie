/**
 * Eye corners and brow of an average face, seen from the front.
 *
 * Each pair holds the distance from the midline and the height, centimetres. The
 * face is symmetric, so one side serves both.
 *
 * @reference MediaPipe at c2dfc22b (Apache-2.0),
 *   mediapipe/modules/face_geometry/data/canonical_face_model.obj: the vertices of the
 *   landmark numbers given here; https://github.com/google-ai-edge/mediapipe
 */
export const HUMAN_BROW_LANDMARKS: {
  /** Corners of the eye, the inner one first: 133 and 33. */
  readonly canthi: readonly [inner: ILandmark, outer: ILandmark];

  /**
   * Lower and upper edge of the brow at five stations, the nose end first:
   * landmarks 55 and 107, 65 and 66, 52 and 105, 53 and 63, 46 and 70.
   *
   * @reference charbaby src/charbaby/stages/features.py at 047e164d (MIT),
   *   `FEATURE_GROUPS`: the landmarks of `brow_right`, in the order in which
   *   `brow_layout` reads them.
   */
  readonly edges: readonly (readonly [lower: ILandmark, upper: ILandmark])[];
} = {
  canthi: [
    [1.856432, 2.585245],
    [4.445859, 2.663991],
  ],
  edges: [
    [
      [1.220941, 4.142165],
      [1.395634, 5.011963],
    ],
    [
      [2.644548, 4.524654],
      [2.760292, 5.100971],
    ],
    [
      [3.734964, 4.508230],
      [3.986562, 5.109487],
    ],
    [
      [4.588603, 4.302037],
      [4.985894, 4.802461],
    ],
    [
      [5.253307, 3.881582],
      [5.720968, 4.254584],
    ],
  ],
};

type ILandmark = readonly [lateral: number, height: number];
