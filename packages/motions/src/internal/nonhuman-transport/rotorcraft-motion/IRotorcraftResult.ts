import type { IAutoMovieMotionEntityPlan, IAutoMovieResult } from "@automovie/interface";

import type { IRotorcraftError } from "./IRotorcraftError";

/** The entity pose plan, including available playback alongside a refusal. */
export type IRotorcraftResult<Link extends string> = IAutoMovieResult<
  IAutoMovieMotionEntityPlan<Link> | null,
  IRotorcraftError
>;
