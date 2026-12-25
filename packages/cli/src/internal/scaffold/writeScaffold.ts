import * as fs from "node:fs";
import * as path from "node:path";

import type { IAutoMovieCliScaffoldProps } from "../../scaffold/IAutoMovieCliScaffoldProps";
import type { IInstructionInstallation } from "./IInstructionInstallation";
import { completeWorkspaceFile } from "./completeWorkspaceFile";
import { createScaffold } from "./createScaffold";
import { installInstructions } from "./installInstructions";
import { isScaffoldInstruction } from "./isScaffoldInstruction";
import { renderScaffoldNextSteps } from "./renderScaffoldNextSteps";
import { renderScaffoldWorkspace } from "./renderScaffoldWorkspace";

/**
 * Write a scaffold into a directory and report the written, kept and removed
 * files.
 *
 * Without `force`, refuses a nonempty target before writing anything. With it,
 * brings the instructions AutoMovie wrote to this version, keeps those that were
 * changed or added since, keeps every other existing file and adds only missing
 * catalog entries to an existing `pnpm-workspace.yaml`. A given workspace file first gains its missing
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
  const existing: fs.Stats | null = readStat(directory);
  if (existing !== null) {
    if (!existing.isDirectory())
      throw new Error(`${directory} exists and is not a directory.`);
    if (force === false && fs.readdirSync(directory).length !== 0)
      throw new Error(
        `${directory} is not empty; pass --force to write into it, keeping every file you wrote or changed.`,
      );
  }
  const files: Record<string, string> = createScaffold(props);
  if (Object.hasOwn(files, "pnpm-workspace.yaml")) {
    const localWorkspace: string = path.join(directory, "pnpm-workspace.yaml");
    const workspaceStat: fs.Stats | null = readStat(localWorkspace);
    if (workspaceStat !== null) {
      if (!workspaceStat.isFile())
        throw new Error(`${localWorkspace} exists and is not a file.`);
      validateWorkspaceFile(localWorkspace);
    }
  }
  if (workspaceFile !== undefined)
    completeWorkspaceFile(
      workspaceFile,
      props.kind === "workspace-production" ? props.member : undefined,
    );
  const instructions: IInstructionInstallation = installInstructions(
    directory,
    Object.fromEntries(
      Object.entries(files).filter(([relative]): boolean =>
        isScaffoldInstruction(relative),
      ),
    ),
  );
  const written: string[] = [...instructions.written];
  const kept: string[] = [];
  for (const [relative, content] of Object.entries(files)) {
    if (isScaffoldInstruction(relative)) continue;
    const file: string = path.join(directory, relative);
    if (fs.existsSync(file)) {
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
    reportFiles("Kept", kept, "existing project file", "") +
    reportFiles(
      "Kept",
      instructions.changed,
      "instruction file",
      " whose text is not the one AutoMovie last wrote here; delete one and run this again to take this version's",
    ) +
    reportFiles(
      "Kept",
      instructions.retired,
      "changed instruction file",
      " this version no longer ships",
    ) +
    reportFiles(
      "Removed",
      instructions.removed,
      "instruction file",
      " this version no longer ships",
    ) +
    renderScaffoldNextSteps(directory, props.kind, kept.length !== 0)
  );
}

/** A titled list of files, or nothing when there are none. */
function reportFiles(
  verb: string,
  files: readonly string[],
  label: string,
  note: string,
): string {
  return files.length === 0
    ? ""
    : `\n\n${verb} ${countFiles(files.length, label)}${note}\n\n` +
        listReportedFiles(files);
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

/** Read stat for an existing path, or null when absent. */
function readStat(target: string): fs.Stats | null {
  try {
    return fs.statSync(target);
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

/** Validate an existing workspace file before writing any scaffold file. */
function validateWorkspaceFile(file: string): void {
  const source: string = fs.readFileSync(fs.realpathSync(file), "utf8");
  try {
    renderScaffoldWorkspace({
      type: "complete",
      directory: path.dirname(file),
      source,
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes(file)) throw error;
    throw new Error(
      `Invalid ${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}
