import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * What an addition adds at a weight of 1 for a target with a delay, over the addition's interval.
 * `null` where it does not fit a curve.
 */
export type LaidAddition = (delay: number) => IAutoMovieStagedCurve | null;
