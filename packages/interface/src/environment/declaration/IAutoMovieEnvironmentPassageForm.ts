import type { IAutoMovieEnvironmentPassageFormBridge } from "./IAutoMovieEnvironmentPassageFormBridge";
import type { IAutoMovieEnvironmentPassageFormRamp } from "./IAutoMovieEnvironmentPassageFormRamp";
import type { IAutoMovieEnvironmentPassageFormStairs } from "./IAutoMovieEnvironmentPassageFormStairs";

/** How a passage gets from one height to the other. */
export type IAutoMovieEnvironmentPassageForm =
  | IAutoMovieEnvironmentPassageFormBridge
  | IAutoMovieEnvironmentPassageFormRamp
  | IAutoMovieEnvironmentPassageFormStairs;
