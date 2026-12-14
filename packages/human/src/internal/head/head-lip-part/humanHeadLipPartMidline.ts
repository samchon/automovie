import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadLayout,
} from "@automovie/interface";

/**
 * The own source's ls or li at the midline, calibration mm. Its distance to
 * stomion is the supplied Euclidean vermilion height.
 */
export function humanHeadLipPartMidline(
  plan: IAutoMovieHumanHeadLayout,
  upper: boolean,
): AutoMovieVector3Tuple {
  const point: [number, number] = upper
    ? plan.landmarks.labraleSuperius
    : plan.landmarks.labraleInferius;
  return [point[0], point[1], 0];
}
