/** Bytes that a session holds, counted from the values. They say nothing about the process. */
export interface IMemory {
  /** Kept answers with their inputs and what they read. */
  readonly retained: number;

  /** The most of these during the current or the last request, before anything was dropped. */
  readonly peak: number;

  /** The declarations of all entries. */
  readonly inputs: number;

  /** Declarations that only pins hold. */
  readonly pinned: number;

  /** States of an entry that are pinned, each once. */
  readonly snapshots: number;
}
