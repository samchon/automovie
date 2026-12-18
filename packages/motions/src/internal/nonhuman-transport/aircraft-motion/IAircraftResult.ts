import type { IAutoMovieMotionEntityPlan, IAutoMovieResult } from "@automovie/interface";

import type { IAircraftError } from "./IAircraftError";

/** The bound attempted motion and any findings about its course or rig. */
export type IAircraftResult<Link extends string> =
  IAutoMovieResult<IAutoMovieMotionEntityPlan<Link>, IAircraftError>;
