/**
 * Shared curve interpolation operations.
 *
 * @module
 */
export { createNaturalSpline } from "../internal/curve-interpolation/createNaturalSpline";
export { prepareMonotonePath } from "../internal/curve-interpolation/prepareMonotonePath";
export type { ISplineWeights } from "../internal/quadratic-spline/ISplineWeights";
export { readSplineWeights } from "../internal/quadratic-spline/readSplineWeights";
