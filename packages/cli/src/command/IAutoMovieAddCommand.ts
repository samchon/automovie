/** Add a production to the workspace rooted at the current directory. */
export interface IAutoMovieAddCommand {
  /** Select the workspace production operation. */
  command: "add";

  /** First segment of the target. Selects `movies/shorts` or `movies/series`. */
  family: "shorts" | "series";

  /**
   * Second segment of the target. It is one portable directory name with no
   * surrounding spaces.
   */
  directory: string;

  /**
   * False refuses a nonempty target. True installs into it: missing files are
   * written and every existing file, configuration included, is kept.
   */
  force: boolean;

  /**
   * When omitted, execution derives the name from `directory`. An explicit
   * `--name` is carried as supplied. The scaffold validates the chosen name.
   */
  name?: string;
}
