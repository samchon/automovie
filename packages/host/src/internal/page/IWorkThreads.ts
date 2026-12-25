/** Threads that share one calculation's work. */
export interface IWorkThreads {
  /**
   * Join one kind of work. The returned function answers in the order of its
   * items, and equal to the caller working alone.
   */
  readonly divide: (
    kind: string,
    shared: unknown,
  ) => (
    items: readonly unknown[],
  ) => unknown[];

  /** End the threads. */
  readonly close: () => void;
}
