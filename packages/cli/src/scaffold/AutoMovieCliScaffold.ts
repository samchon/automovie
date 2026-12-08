import { type IAutoMovieTemplateScaffoldProps } from "@automovie/template";

import type { AutoMovieCommand } from "../command/AutoMovieCommand";
import { DEFAULT_PROJECT_NAME as DEFAULT_SCAFFOLD_PROJECT_NAME } from "../internal/scaffold/DEFAULT_PROJECT_NAME";
import { deriveScaffoldProjectName } from "../internal/scaffold/deriveScaffoldProjectName";
import { promptScaffoldProjectName } from "../internal/scaffold/promptScaffoldProjectName";
import { readScaffoldAddArguments } from "../internal/scaffold/readScaffoldAddArguments";
import { readScaffoldCreateArguments } from "../internal/scaffold/readScaffoldCreateArguments";
import { renderScaffoldNextSteps } from "../internal/scaffold/renderScaffoldNextSteps";
import { selectScaffoldProjectName } from "../internal/scaffold/selectScaffoldProjectName";
import type { IAutoMovieCliProjectNameSelection } from "./IAutoMovieCliProjectNameSelection";

/** Parse scaffold commands and prepare installer prompts and next steps. */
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
