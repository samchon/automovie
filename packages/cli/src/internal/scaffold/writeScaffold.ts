import * as fs from "node:fs";
import * as path from "node:path";

import type { IAutoMovieCliScaffoldProps } from "../../scaffold/IAutoMovieCliScaffoldProps";
import { completeWorkspaceFile } from "./completeWorkspaceFile";
import { createScaffold } from "./createScaffold";
import { isScaffoldInstruction } from "./isScaffoldInstruction";
import { removeUnshippedInstructions } from "./removeUnshippedInstructions";
import { renderScaffoldNextSteps } from "./renderScaffoldNextSteps";

/**
 * Write a scaffold into a directory and report the written, kept and removed
 * files.
 *
 * Without `force`, refuses a nonempty target before writing anything. With it,
 * replaces AutoMovie's instructions, `AGENTS.md` and `.agents/`, removing the
 * files under `.agents/` this version no longer ships, keeps every other
 * existing file and adds only missing catalog entries to an existing
 * `pnpm-workspace.yaml`. A given workspace file first gains its missing
 * catalog entries and the member. A failed write stops there and leaves the
 * files already written.
 *
 * @returns The report: written, kept and removed files relative to the
 * target, each list in code-unit order, then the next steps.
 */
export function writeScaffold(
  directory: string,
  props: IAutoMovieCliScaffoldProps,
  force: boolean,
  workspaceFile?: string,
): string {
  if (
    force === false &&
    fs.existsSync(directory) &&
    fs.readdirSync(directory).length !== 0
  )
    throw new Error(
      `${directory} is not empty; pass --force to write into it, keeping its existing files except AutoMovie's AGENTS.md and .agents/.`,
    );
  const files: Record<string, string> = createScaffold(props);
  if (workspaceFile !== undefined)
    completeWorkspaceFile(
      workspaceFile,
      props.kind === "workspace-production" ? props.member : undefined,
    );
  const removed: string[] = removeUnshippedInstructions(directory, files);
  const written: string[] = [];
  const kept: string[] = [];
  for (const [relative, content] of Object.entries(files)) {
    const file: string = path.join(directory, relative);
    if (
      isScaffoldInstruction(relative) === false &&
      fs.existsSync(file)
    ) {
      if (relative === "pnpm-workspace.yaml" && completeWorkspaceFile(file))
        written.push(relative);
      else kept.push(relative);
      continue;
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, "utf8");
    written.push(relative);
  }
  return (
    `Scaffolded ${countFiles(written.length, "file")} into ${directory}\n\n` +
    listReportedFiles(written) +
    (kept.length === 0
      ? ""
      : `\n\nKept ${countFiles(kept.length, "existing project file")}\n\n` +
        listReportedFiles(kept)) +
    (removed.length === 0
      ? ""
      : `\n\nRemoved ${countFiles(removed.length, "instruction file")} this version no longer ships\n\n` +
        listReportedFiles(removed)) +
    renderScaffoldNextSteps(directory, props.kind, kept.length !== 0)
  );
}

/**
 * Indent each reported file on a line of its own, in UTF-16 code-unit order
 * whatever the host's locale, so each folder's files stay together.
 */
function listReportedFiles(files: readonly string[]): string {
  return [...files]
    .sort((a: string, b: string): number => Number(a > b) - Number(a < b))
    .map((relative: string): string => `  ${relative}`)
    .join("\n");
}

/** Format installer file counts independently of the production host. */
function countFiles(count: number, label: string): string {
  return `${count} ${label}${count === 1 ? "" : "s"}`;
}
