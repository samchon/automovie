import type { IAutoMovieStagingInterval } from "./IAutoMovieStagingInterval";
import type { IAutoMovieStagingMoment } from "./IAutoMovieStagingMoment";

/** When a statement counts: at one moment or at every moment of an interval. */
export type IAutoMovieStagingWindow = IAutoMovieStagingMoment | IAutoMovieStagingInterval;
