import type { IAutoMovieStagedCurve, IAutoMovieStagingResult } from "@automovie/interface";

/** What an addition adds at a weight of 1 for a target with a delay, over the addition's interval. */
export type LaidAddition = (delay: number) => IAutoMovieStagingResult<IAutoMovieStagedCurve>;
