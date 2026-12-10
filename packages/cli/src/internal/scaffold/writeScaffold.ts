import {
  AutoMovieTemplateScaffold,
  type IAutoMovieTemplateScaffoldProps,
} from "@automovie/template";
import * as fs from "node:fs";
import * as path from "node:path";

import { formatCount } from "../text/formatCount";
import { completeScaffoldCatalogs } from "./completeScaffoldCatalogs";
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
 * `pnpm-workspace.yaml`. A given workspace file gains its missing catalog
 * entries first. A failed write stops there and leaves the files already
 * written.
 *
 * @returns The report: written, kept and removed files relative to the
 * target, then the next steps.
 */
export function writeScaffold(
  directory: string,
  props: IAutoMovieTemplateScaffoldProps,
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
  const files: Record<string, string> = AutoMovieTemplateScaffold.create(props);
  if (workspaceFile !== undefined) completeScaffoldCatalogs(workspaceFile);
  const removed: string[] = removeUnshippedInstructions(directory, files);
  const written: string[] = [];
  const kept: string[] = [];
  for (const [relative, content] of Object.entries(files)) {
    const file: string = path.join(directory, relative);
    if (
      AutoMovieTemplateScaffold.isInstruction(relative) === false &&
      fs.existsSync(file)
    ) {
      if (relative === "pnpm-workspace.yaml" && completeScaffoldCatalogs(file))
        written.push(relative);
      else kept.push(relative);
      continue;
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, "utf8");
    written.push(relative);
  }
  return (
    `Scaffolded ${formatCount(written.length, "file")} into ${directory}\n\n` +
    written.map((relative: string): string => `  ${relative}`).join("\n") +
    (kept.length === 0
      ? ""
      : `\n\nKept ${formatCount(kept.length, "existing project file")}\n\n` +
        kept.map((relative: string): string => `  ${relative}`).join("\n")) +
    (removed.length === 0
      ? ""
      : `\n\nRemoved ${formatCount(removed.length, "instruction file")} this version no longer ships\n\n` +
        removed.map((relative: string): string => `  ${relative}`).join("\n")) +
    renderScaffoldNextSteps(directory, props.kind, kept.length !== 0)
  );
}
