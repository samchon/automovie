/** The part of Node's diagnostic report that explains a worker's death. */
export interface IFatalReport {
  /** What happened, such as an exhausted heap. */
  header: { event: string };

  /** The script position at the death. */
  javascriptStack?: { stack?: string[] };

  /** The heap at the death, in bytes. */
  javascriptHeap: {
    usedMemory: number;
    heapSpaces: Record<string, { used: number }>;
  };
}
