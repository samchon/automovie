import type { MotionKnotSegment } from "./MotionKnotSegment";

/**
 * Prepare the excess of the interpolation between the knots `from` and
 * `to`, read for each of their interior samples.
 */
export type MotionKnotMeasure = (from: number, to: number) => MotionKnotSegment;
