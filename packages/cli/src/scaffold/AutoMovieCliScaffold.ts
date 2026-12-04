import {
  AutoMovieTemplateScaffold,
  type IAutoMovieTemplateScaffoldProps,
} from "@automovie/template";
import * as path from "node:path";
import * as readline from "node:readline/promises";

import type { AutoMovieCommand } from "../command/AutoMovieCommand";
import type { IAutoMovieCliProjectNameSelection } from "./IAutoMovieCliProjectNameSelection";
import { readNameOption } from "../internal/scaffold/readNameOption";

/*
 * Longest package name npm accepts.
 */
const NPM_NAME_LIMIT: number = 214;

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
    const name: string = path
      .basename(targetDir)
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .slice(0, NPM_NAME_LIMIT)
      .replace(/^[-._]+|[-.]+$/g, "");
    return name.length === 0 ? AutoMovieCliScaffold.DEFAULT_PROJECT_NAME : name;
  }

  /** Admit the arguments following `add`. */
  export function readAddArguments(
    args: readonly string[],
  ): AutoMovieCommand {
    const positionals: string[] = [];
    let force: boolean = false;
    let name: string | undefined;
    for (let index: number = 0; index < args.length; index++) {
      const token: string = args[index]!;
      if (token === "--force") {
        if (force) throw new Error("--force may be supplied only once for add.");
        force = true;
      } else if (token === "--name") {
        if (name !== undefined)
          throw new Error("--name may be supplied only once for add.");
        name = readNameOption(args[++index]);
      } else if (token.startsWith("-"))
        throw new Error(
          `Unknown add option ${JSON.stringify(token)}; add accepts --name and --force.`,
        );
      else positionals.push(token);
    }
    if (positionals.length !== 1)
      throw new Error(
        `add needs exactly one shorts/<name> or series/<name> target; received ${positionals.length}.`,
      );

    // Split the one target into its closed family and one directory segment.
    const parts: string[] = positionals[0]!.split("/");
    const family: string = parts[0]!;
    if (parts.length !== 2 || (family !== "shorts" && family !== "series"))
      throw new Error(
        `add needs a shorts/<name> or series/<name> target; received ${JSON.stringify(positionals[0])}.`,
      );
    const directory: string = parts[1]!;
    let admitted: string;
    try {
      admitted = AutoMovieTemplateScaffold.assertProjectName(directory);
    } catch (cause) {
      throw new Error(
        `add needs one portable directory name after ${family}/; received ${JSON.stringify(directory)}.`,
        { cause },
      );
    }
    if (admitted !== directory)
      throw new Error(
        `add needs a directory name without surrounding spaces; received ${JSON.stringify(directory)}.`,
      );
    return {
      command: "add",
      family,
      directory,
      force,
      ...(name === undefined ? {} : { name }),
    };
  }

  /** Admit the arguments following `create`. */
  export function readCreateArguments(
    args: readonly string[],
  ): AutoMovieCommand {
    const positionals: string[] = [];
    let workspace: boolean = false;
    let force: boolean = false;
    let name: string | undefined;
    for (let index: number = 0; index < args.length; index++) {
      const token: string = args[index]!;
      if (token === "--force") {
        if (force)
          throw new Error("--force may be supplied only once for create.");
        force = true;
      } else if (token === "--workspace") {
        if (workspace)
          throw new Error("--workspace may be supplied only once for create.");
        workspace = true;
      } else if (token === "--name") {
        if (name !== undefined)
          throw new Error("--name may be supplied only once for create.");
        name = readNameOption(args[++index]);
      } else if (token.startsWith("-"))
        throw new Error(
          `Unknown create option ${JSON.stringify(token)}; create accepts --workspace, --name and --force (spell a directory beginning with - as ./${token}).`,
        );
      else positionals.push(token);
    }
    if (positionals.length !== 1)
      throw new Error(
        `create needs exactly one target directory; received ${positionals.length}.`,
      );
    const directory: string = positionals[0]!;
    if (directory.trim().length === 0)
      throw new Error("create needs a non-blank target directory.");
    return {
      command: "create",
      directory,
      workspace,
      force,
      ...(name === undefined ? {} : { name }),
    };
  }

  /** Render the next steps printed after scaffold installation. */
  export function renderNextSteps(
    directory: string,
    kind: IAutoMovieTemplateScaffoldProps["kind"],
  ): string {
    if (kind === "workspace")
      return (
        `\n\nNext (from ${directory}):\n` +
        `  1. Read README.md and AGENTS.md. The workspace has no production yet.\n` +
        `  2. Run pnpm install.\n` +
        `  3. Add a production with pnpm automovie add shorts/<name> or series/<name>, then pnpm install again.\n`
      );
    if (kind === "workspace-production")
      return (
        `\n\nNext:\n` +
        `  1. Run pnpm install at the workspace root to link the production.\n` +
        `  2. Read README.md in ${directory} and the workspace AGENTS.md. This is an empty harness.\n` +
        `  3. Author the production in TypeScript under src with the public AutoMovie package APIs.\n` +
        `  4. Run pnpm run lint and pnpm run evidence there.\n`
      );
    return (
      `\n\nNext (from ${directory}):\n` +
      `  1. Read README.md and AGENTS.md. This is an empty harness.\n` +
      `  2. Run pnpm install.\n` +
      `  3. Author the production in TypeScript under src with the public AutoMovie package APIs.\n` +
      `  4. Run pnpm run lint for source and pnpm run evidence for checklist answers.\n`
    );
  }

  /** Ask for a project name when the create target is the current directory. */
  export async function promptProjectName(): Promise<string> {
    if (process.stdin.isTTY !== true || process.stdout.isTTY !== true)
      return AutoMovieCliScaffold.DEFAULT_PROJECT_NAME;
    const terminal: readline.Interface = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    try {
      const answer: string = await terminal.question(
        `Project name (${AutoMovieCliScaffold.DEFAULT_PROJECT_NAME}): `,
      );
      return answer.trim() === ""
        ? AutoMovieCliScaffold.DEFAULT_PROJECT_NAME
        : answer;
    } finally {
      terminal.close();
    }
  }

  /**
   * Choose a typed or derived name, or return `undefined` when prompting is
   * needed.
   */
  export function selectProjectName(
    props: IAutoMovieCliProjectNameSelection,
  ): string | undefined {
    if (props.name !== undefined) return props.name;
    const target: string = path.resolve(props.cwd, props.directory);
    if (target === path.resolve(props.cwd)) return undefined;
    return AutoMovieCliScaffold.deriveProjectName(target);
  }
}
