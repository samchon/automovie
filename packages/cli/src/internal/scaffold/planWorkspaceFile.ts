import * as fs from "node:fs";
import * as path from "node:path";

import type { IWorkspaceCompletion } from "./IWorkspaceCompletion";
import type { IWorkspaceSource } from "./IWorkspaceSource";
import { renderScaffoldWorkspace } from "./renderScaffoldWorkspace";

/**
 * Render a workspace file with its missing catalog entries and a member it does not cover, and write
 * nothing.
 *
 * @param member The member's path from the file's folder, with forward slashes.
 * @throws When the file is not valid or excludes the member.
 */
export function planWorkspaceFile(
  input: string | IWorkspaceSource,
  member?: string,
): IWorkspaceCompletion {
  const prepared = typeof input === "string" ? undefined : input;
  const file = typeof input === "string" ? input : input.file;
  const target = prepared?.target ?? fs.realpathSync(file);
  const source = prepared?.source ?? fs.readFileSync(target, "utf8");
  try {
    const next: string = renderScaffoldWorkspace({
      type: "complete",
      directory: path.dirname(file),
      source,
      ...(member === undefined ? {} : { member }),
    }, undefined, prepared);
    return { file, target, source, next };
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes(file)) throw error;
    throw new Error(
      `Invalid ${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}
