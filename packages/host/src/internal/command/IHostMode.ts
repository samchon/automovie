/** One way to call a command that reads its own part of the options. */
export interface IHostMode {
  /** How messages and help name the mode. */
  readonly name: string;

  /** Capture request keys the mode reads, or null when it reads every one. */
  readonly request: readonly string[] | null;
}
