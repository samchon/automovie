/** Version request from a lone `-v` or `--version` flag. */
export interface IAutoMovieVersionCommand {
  /** Print the installed package's version. */
  command: "version";
}
