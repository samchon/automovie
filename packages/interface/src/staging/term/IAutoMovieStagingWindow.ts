import type { IAutoMovieStagingInterval } from "./IAutoMovieStagingInterval";
import type { IAutoMovieStagingMoment } from "./IAutoMovieStagingMoment";

/**
 * When a statement counts: at one moment or at every moment of an interval.
 *
 * Where an impact happens at a moment, a single moment and the end of an interval are
 * the state before it, and the begin of an interval is the state after it. So a wish
 * for the speed with which something leaves an impact begins there.
 */
export type IAutoMovieStagingWindow = IAutoMovieStagingMoment | IAutoMovieStagingInterval;
