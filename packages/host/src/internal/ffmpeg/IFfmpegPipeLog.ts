/** The bounded diagnostic end of a process's log. */
export interface IFfmpegPipeLog {
  /** Receive complete UTF-8 code points from the process stream. */
  push(chunk: string): void;

  /** Return the retained suffix and forget it. */
  finish(): string;

  /** Whether the log grew beyond the retained suffix. */
  truncated(): boolean;
}
