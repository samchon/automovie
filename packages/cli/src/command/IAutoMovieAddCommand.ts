/** Add a production to the workspace rooted at the current directory. */
export interface IAutoMovieAddCommand {
  /** Select the workspace production operation. */
  command: "add";

  /** A folder inside the workspace, absolute or relative to its root. */
  directory: string;

  /** Allow a nonempty target while preserving existing production files. */
  force: boolean;

  /**
   * The package name. Defaults to the name in the target's `package.json`, else
   * one derived from its folder and no other member's. npm's rules are checked
   * during execution.
   */
  name?: string;
}
