/**
 * Usage request from an empty token list, a lone `-h` or `--help` flag, or one
 * after `create` or `add`.
 */
export interface IAutoMovieHelpCommand {
  /** Print the usage text. */
  command: "help";
}
