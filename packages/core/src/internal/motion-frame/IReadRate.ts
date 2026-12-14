import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import type { IAt } from "./IAt";

export type IReadRate<Input> = IAt<IAutoMovieMotionFrameSample | null, Input>;
