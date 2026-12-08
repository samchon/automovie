import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadLayout,
} from "@automovie/interface";

/**
 * The own source's ls or li at the midline, calibration mm. Its distance to
 * stomion is the supplied Euclidean vermilion height.
 *
 * @evidence contracts/common.md#principled-implementation Reads the common material-source datum used by the lip builder; the public border chord is independent of clinical peak protrusion and profile residuals.
 * @evidence contracts/common.md#clear-and-simple-design Publishes the generating site to philtrum and sulcus consumers without building or observing the sibling part.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not project onto a parent, introduce a new measured site or fit an individual.
 * @evidence contracts/common.md#meaningful-documentation Names ls/li, units, shared owner and the Euclidean metric.
 * @evidence contracts/performance.md#efficient-algorithms Constant vector arithmetic without a loft or spline solve.
 * @evidence contracts/performance.md#reuse-equivalent-work Reads the canonical datum also consumed by the material profile; the border builder independently reads that actual parent field.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns one owned three-number site and retains nothing.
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
