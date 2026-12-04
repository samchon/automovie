import { type IAutoMovieTemplateScaffoldProps } from "@automovie/template";
import type { AutoMovieCommand } from "../command/AutoMovieCommand";
import type { IAutoMovieCliProjectNameSelection } from "./IAutoMovieCliProjectNameSelection";
import { deriveScaffoldProjectName } from "../internal/scaffold/deriveScaffoldProjectName";
import { readScaffoldAddArguments } from "../internal/scaffold/readScaffoldAddArguments";
import { readScaffoldCreateArguments } from "../internal/scaffold/readScaffoldCreateArguments";
import { renderScaffoldNextSteps } from "../internal/scaffold/renderScaffoldNextSteps";
import { promptScaffoldProjectName } from "../internal/scaffold/promptScaffoldProjectName";
import { selectScaffoldProjectName } from "../internal/scaffold/selectScaffoldProjectName";

/**
 * Public APIs for admitting create/add requests and naming and guiding a new
 * AutoMovie scaffold.
 *
 * The CLI uses this non-callable namespace to keep scaffold setup behavior
 * together while command dispatch and production commands remain separate.
 */
export namespace AutoMovieCliScaffold {
  /**
   * The project name used when none is typed and none can be derived: offered
   * as the prompt's default, used as-is without a terminal, and the fallback
   * for a directory name with no usable character.
   */
  export const DEFAULT_PROJECT_NAME: string = "automovie-examples";

  /** Derive a package-safe project name from a target directory. */
  export function deriveProjectName(targetDir: string): string {
    return deriveScaffoldProjectName(targetDir);
  }

  /** Admit the arguments following `add`. */
  export function readAddArguments(
    args: readonly string[],
  ): AutoMovieCommand {
    return readScaffoldAddArguments(args);
  }

  /** Admit the arguments following `create`. */
  export function readCreateArguments(
    args: readonly string[],
  ): AutoMovieCommand {
    return readScaffoldCreateArguments(args);
  }

  /** Render the next steps printed after scaffold installation. */
  export function renderNextSteps(
    directory: string,
    kind: IAutoMovieTemplateScaffoldProps["kind"],
  ): string {
    return renderScaffoldNextSteps(directory, kind);
  }

  /** Ask for a project name when the create target is the current directory. */
  export async function promptProjectName(): Promise<string> {
    return promptScaffoldProjectName();
  }

  /**
   * Choose a typed or derived name, or return `undefined` when prompting is
   * needed.
   */
  export function selectProjectName(
    props: IAutoMovieCliProjectNameSelection,
  ): string | undefined {
    return selectScaffoldProjectName(props);
  }
}
