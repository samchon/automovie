/** Run a production's exported test functions. */
export interface IAutoMovieTestCommand {
  /** Select the production test runner. */
  command: "test";

  /** Remaining tokens in order. The runner validates them during execution. */
  args: string[];
}
