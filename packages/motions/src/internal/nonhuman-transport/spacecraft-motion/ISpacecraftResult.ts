import type { IAutoMovieMotionEntityPlan, IAutoMovieResult } from "@automovie/interface";

import type { ISpacecraftError } from "./ISpacecraftError";

/** The displayed root plan or the available entry with the original course findings. */
export type ISpacecraftResult<Link extends string> = IAutoMovieResult<
  IAutoMovieMotionEntityPlan<Link> | null,
  ISpacecraftError
>;
