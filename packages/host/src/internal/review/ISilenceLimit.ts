/** Waits, one after another, that a report of the awaited page prolongs. */
export interface ISilenceLimit {
  /** The page has reported: the present wait starts its budget again. */
  readonly hear: () => void;

  /** Wait for a task, or reject naming `what` after a silence of the budget. */
  readonly wait: (what: string, task: Promise<unknown>) => Promise<void>;
}
