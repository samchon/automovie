import type { IAutoMovieCommand } from "../command/IAutoMovieCommand";
import { DEFAULT_PROJECT_NAME as DEFAULT_SCAFFOLD_PROJECT_NAME } from "../internal/scaffold/DEFAULT_PROJECT_NAME";
import { assertScaffoldProjectName } from "../internal/scaffold/assertScaffoldProjectName";
import { createScaffold } from "../internal/scaffold/createScaffold";
import { deriveScaffoldProjectName } from "../internal/scaffold/deriveScaffoldProjectName";
import { isScaffoldInstruction } from "../internal/scaffold/isScaffoldInstruction";
import { promptScaffoldProjectName } from "../internal/scaffold/promptScaffoldProjectName";
import { readScaffoldAddArguments } from "../internal/scaffold/readScaffoldAddArguments";
import { readScaffoldCreateArguments } from "../internal/scaffold/readScaffoldCreateArguments";
import { renderScaffoldNextSteps } from "../internal/scaffold/renderScaffoldNextSteps";
import { renderScaffoldWorkspace } from "../internal/scaffold/renderScaffoldWorkspace";
import { selectScaffoldProjectName } from "../internal/scaffold/selectScaffoldProjectName";
import type { IAutoMovieCliProjectNameSelection } from "./IAutoMovieCliProjectNameSelection";
import type { IAutoMovieCliScaffoldProps } from "./IAutoMovieCliScaffoldProps";
import type { IAutoMovieCliWorkspaceRequest } from "./IAutoMovieCliWorkspaceRequest";

/** Prepare installation files, commands, prompts and next steps. */
export namespace AutoMovieCliScaffold {
  /**
   * Prompt default, noninteractive name, and fallback for unusable names.
   */
  export const DEFAULT_PROJECT_NAME: string = DEFAULT_SCAFFOLD_PROJECT_NAME;

  /** Derive a package-safe project name from a target directory. */
  export function deriveProjectName(targetDir: string): string {
    return deriveScaffoldProjectName(targetDir);
  }

  /** Admit the arguments following `add`. */
  export function readAddArguments(args: readonly string[]): IAutoMovieCommand {
    return readScaffoldAddArguments(args);
  }

  /** Admit the arguments following `create`. */
  export function readCreateArguments(
    args: readonly string[],
  ): IAutoMovieCommand {
    return readScaffoldCreateArguments(args);
  }

  /**
   * Render the next steps printed after scaffold installation; a target that
   * already held the scaffold gets no new-folder steps.
   */
  export function renderNextSteps(
    directory: string,
    kind: IAutoMovieCliScaffoldProps["kind"],
    installed: boolean,
  ): string {
    return renderScaffoldNextSteps(directory, kind, installed);
  }

  /**
   * Ask for a project name when the create target is the current directory
   * and holds no installed production.
   */
  export async function promptProjectName(): Promise<string> {
    return promptScaffoldProjectName();
  }

  /**
   * Choose the typed `--name`, else the `package.json` name of a production
   * already installed in the target, else a name derived from a target other
   * than the current directory; return `undefined` when prompting is needed.
   *
   * @throws If the target's `package.json` exists but cannot be read as JSON.
   */
  export function selectProjectName(
    props: IAutoMovieCliProjectNameSelection,
  ): string | undefined {
    return selectScaffoldProjectName(props);
  }

  /**
   * Assemble the files for one AutoMovie installation.
   *
   * Standalone productions receive local skills and catalogs.
   * Workspace roots receive shared skills and member catalogs. Workspace
   * productions receive their project files and read skills from the root.
   *
   * @param props The installation kind and name.
   * @returns UTF-8 text keyed by path relative to the installation. Paths use
   *   forward slashes. The caller writes the files to disk.
   * @throws If the project name is refused, packaged inputs cannot be read, or
   *   two scaffold sources claim the same output path.
   */
  export function create(
    props: IAutoMovieCliScaffoldProps,
  ): Record<string, string> {
    return createScaffold(props);
  }

  /**
   * Tell whether AutoMovie owns a path `create` returns.
   *
   * AutoMovie owns only its shipped agent instructions: `AGENTS.md` and
   * everything under `.agents/`. An installer replaces them with the
   * installed version. Every other file, such as `package.json`,
   * `vite.config.ts`, `tsconfig.json`, `PROJECT.md` and source, belongs to
   * the project once written. An installer writes it only when it is missing
   * and never overwrites the project's copy.
   *
   * @param relative A key of the map `create` returns: relative to the
   *   installation, with forward slashes.
   * @returns True for AutoMovie's shipped instructions.
   */
  export function isInstruction(relative: string): boolean {
    return isScaffoldInstruction(relative);
  }

  /**
   * Render pnpm settings for a new installation or complete an existing file.
   *
   * A new workspace adds member globs. Both new layouts include the
   * `automovie` catalog for SDK packages, pnpm's default catalog for
   * third-party packages and the build policy of the scaffold's own
   * dependencies. For an existing file, add only missing catalog entries;
   * default-catalog entries go to a top-level `catalog` when the file keeps
   * its default catalog there, and to `catalogs.default` otherwise.
   * Compatible linked SDK siblings supply missing scoped entries when no
   * override owns them. Return the original text when every entry exists.
   *
   * @param input A `create` request for a new layout or a `complete` request
   *   with the existing YAML and its directory.
   * @returns Workspace YAML. The caller writes any changes.
   * @throws If required package data or a linked manifest cannot be read, or
   *   the existing YAML or a required mapping is invalid.
   */
  export function renderWorkspace(
    input: IAutoMovieCliWorkspaceRequest.Input,
  ): string {
    return renderScaffoldWorkspace(input);
  }

  /**
   * Trim a name and check the scaffold's directory-segment rules.
   *
   * @param name The supplied project or workspace name.
   * @returns The trimmed name.
   * @throws If the trimmed name is empty, is `.` or `..`, ends in a dot,
   *   contains a reserved path character or ASCII control character below
   *   U+0020, or starts with a reserved device name followed by a dot or the
   *   end of the name.
   */
  export function assertProjectName(name: string): string {
    return assertScaffoldProjectName(name);
  }
}
