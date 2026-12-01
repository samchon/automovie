/**
 * One host memory sample in bytes, without a process handle or timer.
 *
 * The populations overlap: do not add external and array-buffer accounting to
 * RSS as disjoint allocations. The host supplies finite nonnegative
 * observations; no allocation ceiling follows.
 */

export interface IAutoMovieMemoryUsage {
  /** Resident bytes sampled by the host. */
  rss: number;

  /** Allocated managed heap bytes. */
  heapTotal: number;

  /** Used managed heap bytes. */
  heapUsed: number;

  /** Host-reported external allocation bytes. */
  external: number;

  /** Array buffer bytes within host accounting. */
  arrayBuffers: number;
}
