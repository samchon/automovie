import type { IAutoMovieShotPush } from "./IAutoMovieShotPush";
import type { IAutoMovieShotRefuse } from "./IAutoMovieShotRefuse";

/** Camera sphere clearance policy. */
export type IAutoMovieShotClearance = IAutoMovieShotRefuse | IAutoMovieShotPush;
