/** Bounded diagnostic text and an optional incremental reference decoder. */
export interface IFfmpegPipeLog {
  /** Receive complete UTF-8 code points from the process stream. */
  push(chunk: string): void;

  /** Deliver a final unterminated line and return the retained suffix. */
  finish(): string;

  /** Whether the log grew beyond the retained suffix. */
  truncated(): boolean;
}
