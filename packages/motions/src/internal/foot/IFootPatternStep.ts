import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

/**
 * The side and target of one footfall in a foot pattern.
 */
export type IFootPatternStep = Pick<IAutoMovieMotionHumanBase.IFootfall<string>, "side" | "target">;
