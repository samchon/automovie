/** What a worker's JavaScript heap held over a span of a test run, in bytes. */
export interface IHeapUse {
  /** The largest use, which V8 reaches right before a collection. */
  peak: number;

  /** The use after the last collection, which later tests start from. */
  kept: number;
}
