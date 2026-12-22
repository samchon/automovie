import type { IAutoMoviePerformanceReader } from "@automovie/interface";

/** What a camera placement reads of a performance: the clock and the framed performers. */
export type ICameraSample = Pick<IAutoMoviePerformanceReader.ISample, "filmSecond" | "performers">;
