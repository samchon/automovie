import type { IAutoMovieShotPush } from "./IAutoMovieShotPush";
import type { IAutoMovieShotRefuse } from "./IAutoMovieShotRefuse";

/** Camera sphere policy. Jolt 7f019b736a52 ShapeCast.h:55–59. */
export type IAutoMovieShotClearance = IAutoMovieShotRefuse | IAutoMovieShotPush;
