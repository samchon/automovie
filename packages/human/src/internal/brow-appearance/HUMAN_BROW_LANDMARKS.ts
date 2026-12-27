/**
 * Eye corners and brow of an average face, seen from the front, centimetres. Lateral places are ways from the
 * midline. The face is symmetric, so one side serves both.
 *
 * The lower edge of the brow stands over the inner corner, the rim of the iris on both sides, the pupil and the
 * outer corner as on 100 women and 100 men, whose brow is up to 3 mm lower and has no arch.
 *
 * ESTIMATE: the survey prints the lower edge alone. The breadths are those of a brow that narrows evenly from
 * its head to its tail.
 *
 * @reference [MediaPipe](https://github.com/google-ai-edge/mediapipe): canonical eye corners (landmarks 133 and 33)
 * @reference Gao et al. (2025), periorbital measures of young Caucasian adults: lower edge of the brow over the inner corner
 *   17.52 and 17.36 mm, over the margin of the upper lid at the medial limbus 11.64 and 11.03, at the pupil 10.93 and
 *   9.48, at the lateral limbus 12.04 and 9.73, over the outer corner 18.53 and 15.92, women and men
 */
export const HUMAN_BROW_LANDMARKS: {
  /** Corners of the eye, the inner one first: 133 and 33. */
  readonly canthi: readonly [inner: ILandmark, outer: ILandmark];

  /** Stations of the brow, the nose end first. */
  readonly stations: readonly IStation[];
} = {
  canthi: [
    [1.856432, 2.585245],
    [4.445859, 2.663991],
  ],
  stations: [
    { lateral: 1.5, breadth: 0.85, above: [1.85, 1.87] },
    { lateral: 2.68, breadth: 0.73, above: [1.82, 1.7] },
    { lateral: 3.8, breadth: 0.61, above: [1.89, 1.62] },
    { lateral: 4.62, breadth: 0.45, above: [2.07, 1.74] },
    { lateral: 5.3, breadth: 0.3, above: [2.1, 1.76] },
  ],
};

type ILandmark = readonly [lateral: number, height: number];

interface IStation {
  readonly lateral: number;
  readonly breadth: number;
  /** Lower edge over the middle between the heights of the two corners. */
  readonly above: readonly [women: number, men: number];
}
