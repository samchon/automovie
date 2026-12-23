import type { IAutoMovieStagingInterval } from "./IAutoMovieStagingInterval";
import type { IAutoMovieStagingMoment } from "./IAutoMovieStagingMoment";

/**
 * When a statement counts: at one moment or at every moment of an interval.
 *
 * Where an impact happens at a moment, a single moment and the end of an interval are
 * the state before it, and the begin of an interval is the state after it. A speed that
 * is wished at a single moment of a body that nothing leads behind it is the exception:
 * it is the speed with which the body leaves.
 */
export type IAutoMovieStagingWindow = IAutoMovieStagingMoment | IAutoMovieStagingInterval;
