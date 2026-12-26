import * as path from "node:path";

import { createScaffold } from "../internal/scaffold/createScaffold";
import { derivePackageName } from "../internal/scaffold/derivePackageName";
import { isScaffoldInstruction } from "../internal/scaffold/isScaffoldInstruction";
import { renderScaffoldWorkspace } from "../internal/scaffold/renderScaffoldWorkspace";
import type { IAutoMovieCliScaffoldProps } from "./IAutoMovieCliScaffoldProps";
import type { IAutoMovieCliWorkspaceRequest } from "./IAutoMovieCliWorkspaceRequest";

/** Prepare the files of an installation. */
export namespace AutoMovieCliScaffold {
  /**
   * Derive the package name an installation in a folder gets without `--name`.
   *
   * The folder's own name is spelled in Latin letters, in any script. The
   * folder need not exist and nothing is written. A `package.json` the folder
   * already holds is not read, although an installer keeps the name in it.
   *
   * @param targetDir The installation folder, absolute or relative to the
   *   working directory.
   * @param taken The package names other workspace members hold. A taken name
   *   gets the next free number.
   * @returns A name npm accepts.
   * @throws When the folder name holds nothing to spell, or npm refuses the
   *   result.
   */
  export function deriveProjectName(
    targetDir: string,
    taken?: ReadonlySet<string>,
  ): string {
    return derivePackageName(path.basename(path.resolve(targetDir)), taken);
  }

  /**
   * Assemble the files for one AutoMovie installation.
   *
   * Standalone productions receive local skills and catalogs.
   * Workspace roots receive shared skills and member catalogs. Workspace
   * productions receive their project files and read skills from the root.
   *
   * @param props The installation kind and names.
   * @returns UTF-8 text keyed by path relative to the installation. Paths use
   *   forward slashes. The caller writes the files to disk.
   * @throws If npm refuses the package name, a workspace member path is invalid,
   *   packaged inputs cannot be read, or two scaffold sources claim the same
   *   output path.
   */
  export function create(
    props: IAutoMovieCliScaffoldProps,
  ): Record<string, string> {
    return createScaffold(props);
  }

  /**
   * Tell whether AutoMovie owns a path `create` returns.
   *
   * AutoMovie owns only the agent instructions it ships, `AGENTS.md` and
   * its pages under `.agents/`. An installer brings each to the installed
   * version while it still holds the text AutoMovie wrote, and keeps one the
   * project changed. Every other file, such as `package.json`,
   * `lint.config.ts`, `tsconfig.json`, `PROJECT.md` and source, belongs to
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
   * A new workspace adds member patterns. Both new layouts include the
   * `automovie` catalog for SDK packages, pnpm's default catalog for
   * third-party packages and the build policy of both. The catalogs offer every
   * SDK package and what those packages need beside them. For an existing file, add only missing catalog entries, and
   * the requested member when no pattern covers it; default-catalog entries go
   * to a top-level `catalog` when the file keeps its default catalog there, and
   * to `catalogs.default` otherwise. SDK packages found beside a local one
   * supply missing SDK entries when no override owns them. Return the original text
   * when nothing is missing.
   *
   * @param input A `create` request for a new layout or a `complete` request
   *   with the existing YAML and its directory.
   * @returns Workspace YAML. The caller writes any changes.
   * @throws If required package data or a linked manifest cannot be read, the
   *   existing YAML or a required mapping is invalid, or the member path is
   *   invalid or excluded.
   */
  export function renderWorkspace(
    input: IAutoMovieCliWorkspaceRequest.Input,
  ): string {
    return renderScaffoldWorkspace(input);
  }
}
