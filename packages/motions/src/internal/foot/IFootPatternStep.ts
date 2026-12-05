import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

export type IFootPatternStep = Pick<IAutoMovieMotionHumanBase.IFootfall<string>, "side" | "target">;
