/** Create a standalone production or workspace at one target directory. */
export interface IAutoMovieCreateCommand {
  /** Select the scaffold creation operation. */
  command: "create";

  /**
   * Target resolved from the working directory at execution. Type `--` before a
   * relative name beginning with `-`.
   */
  directory: string;

  /** False creates one production. True creates a pnpm workspace root. */
  workspace: boolean;

  /**
   * Allow a nonempty target. Replace shipped instructions, write missing files
   * and keep other existing files. An existing workspace catalog gains only
   * missing entries.
   */
  force: boolean;

  /**
   * The package name. Defaults to the name in the target's `package.json`, else
   * one derived from its folder. npm's rules are checked during execution.
   */
  name?: string;
}
