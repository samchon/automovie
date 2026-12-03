/** Read production observations or run and gate declared checks. */
export interface IAutoMovieCheckCommand {
  /** Select the production check option reader. */
  command: "check";

  /** Remaining tokens in order. Check validates them during execution. */
  args: string[];
}
