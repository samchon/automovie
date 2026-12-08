/** Create a standalone production or workspace at one target directory. */
export interface IAutoMovieCreateCommand {
  /** Select the scaffold creation operation. */
  command: "create";

  /**
   * Target resolved from the working directory at execution. Prefix a relative
   * name beginning with `-` with `./`.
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

  /** The scaffold validates explicit and derived names during execution. */
  name?: string;
}
