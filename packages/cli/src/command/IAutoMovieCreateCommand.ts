/** Create a standalone production or workspace at one target directory. */
export interface IAutoMovieCreateCommand {
  /** Select the scaffold creation operation. */
  command: "create";

  /**
   * The nonblank directory token as supplied. Execution resolves it against the
   * current working directory. Spell a relative directory beginning with a
   * hyphen with a leading `./`.
   */
  directory: string;

  /** False creates one production. True creates a pnpm workspace root. */
  workspace: boolean;

  /**
   * False refuses a nonempty target. True installs into it: AutoMovie's
   * `AGENTS.md` and `.agents/` are replaced, missing files are written and
   * every other existing file, configuration included, is kept. An existing
   * `pnpm-workspace.yaml` gains only missing catalog entries.
   */
  force: boolean;

  /**
   * When omitted, execution derives or asks for the name. An explicit `--name`
   * is carried as supplied. The scaffold validates the chosen name.
   */
  name?: string;
}
