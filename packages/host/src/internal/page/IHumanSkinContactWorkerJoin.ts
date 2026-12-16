/** One caller-side join in the process monotonic performance.now clock. */
export interface IHumanSkinContactWorkerJoin {
  /**
   * Ready covers deferred startup. Drain covers reply collection after a
   * join, excluding result scatter. RetryClear precedes a new bake binding.
   */
  readonly type:
    | "ready"
    | "pieces"
    | "failedOverlap"
    | "fit"
    | "sample"
    | "broadcast"
    | "retryClear"
    | "drain";
  /**
   * Interval start on the caller clock in milliseconds.
   *
   * @minimum 0
   */
  readonly startMs: number;
  /**
   * Interval end on the caller clock in milliseconds.
   *
   * @minimum 0
   */
  readonly endMs: number;
}
