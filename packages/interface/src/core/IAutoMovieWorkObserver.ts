/**
 * Work of one synchronous calculation in the current request.
 *
 * Pass the observer only to work that runs. Omit it for ordinary execution.
 * A prepared calculation must accept the observer anew on every read. It
 * cannot retain it, include it in a cache key or change the answer for it.
 */
export interface IAutoMovieWorkObserver {
  /**
   * Charge before dispatch. Count one by default, or a nonnegative integer.
   * Operations count primitive work, traversed counts bytes read or written,
   * dependencies count visits and boundaries count distinct clock cuts.
   * Each attempt counts once, including a renewal with new information.
   * Charge the renewal separately when such an attempt starts.
   */
  readonly debit: (
    resource: "operations" | "traversed" | "dependencies" | "attempts" | "renewals" | "boundaries",
    count?: number,
  ) => void;

  /**
   * Reserve a temporary allocation in bytes before creating it. Call the
   * returned release once in a finally block when its last use ends, even
   * on failure. Views on the same live allocation share its reservation.
   */
  readonly reserve: (bytes: number) => () => void;
}
