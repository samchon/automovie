/** Cuts text that arrives in chunks into its lines. */
export interface ILineReader {
  /** Take a chunk, which may end anywhere, and hand on every line that it ends. */
  push(chunk: string): void;

  /** Hand on a last line without an end. */
  finish(): void;
}
