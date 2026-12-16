/** One JSON line ready for dispatch after all source cleanup has finished. */
export interface IExportCommandOutput {
  /** Route success to stdout and refusal to stderr. */
  readonly exitCode: 0 | 1;
  /** Serialized report or refusal, without a trailing newline. */
  readonly line: string;
}
