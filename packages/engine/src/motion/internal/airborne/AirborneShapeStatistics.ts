import type { AutoMovieEngineMotionAirborneRotation } from "../../AutoMovieEngineMotionAirborneRotation";

/*
 * Observe one physical-planning operation without inserting hot-path callbacks.
 *
 * The caller explicitly supplies this handle to one or more histories and reads
 * independent snapshots outside its timed/physical work. Counts are cumulative
 * across those histories and their clears. A snapshot callback replacement is
 * never invoked by physics, so it cannot hide its failure.
 */
export function AirborneShapeStatistics(): AirborneShapeStatistics.IObserver {
  const statistics: AirborneShapeStatistics.IStatistics = {
    queries: 0,
    memoHits: 0,
    uniqueNumericNodes: 0,
    factorizations: 0,
    publicJacobi: 0,
    analyticAttempts: 0,
    analyticAccepted: 0,
    analyticFallbacks: 0,
  };
  return {
    counters: statistics,
    read: (): AirborneShapeStatistics.IStatistics => ({ ...statistics }),
  };
}

/*
 * Native physical-work populations and the handle that observes them.
 */
export namespace AirborneShapeStatistics {
  /*
   * Actual event totals over all histories supplied the same observer.
   */
  export type IStatistics = AutoMovieEngineMotionAirborneRotation.IStatistics;

  /*
   * A native operation's counter handle with an independently owned snapshot.
   */
  export type IObserver = AutoMovieEngineMotionAirborneRotation.IObserver;

  /*
   * Borrow native counter storage once when a history is constructed.
   */
  export function borrow(observer?: IObserver): IStatistics | undefined {
    return observer?.counters;
  }
}
