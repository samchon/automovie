import fs from "node:fs";
import path from "node:path";

import type { ISatisfiedInspection } from "./ISatisfiedInspection.ts";
import type { ISatisfiedProblem } from "./ISatisfiedProblem.ts";
import { inspectSatisfiedLines } from "./inspectSatisfiedLines.ts";

/** Characters of a section's text that one error line shows. */
const EXCERPT = 160;

/**
 * Checks that every `##` section below a package's `predicate/` folder ends
 * with `- satisfied: true`.
 *
 * Reads every Markdown file of the folder and prints one line for each error,
 * then the totals. A folder that is missing or holds no Markdown file fails.
 *
 * @param root Package folder.
 * @param base Folder that the printed paths are relative to.
 * @param print Receives each line of the report.
 * @returns Whether no error was found.
 */
export function checkSatisfiedLines(root: string, base: string, print: (line: string) => void): boolean {
  const folder: string = path.join(root, "predicate");
  const files: string[] = fs.existsSync(folder)
    ? fs
        .readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry: fs.Dirent): boolean => entry.isFile() && entry.name.toLowerCase().endsWith(".md"))
        .map((entry: fs.Dirent): string => relative(path.join(entry.parentPath, entry.name), base))
        .sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0))
    : [];
  if (files.length === 0) {
    print(`Satisfied lines: ${relative(folder, base)} is missing or holds no statement.`);
    return false;
  }
  const totals: Record<ISatisfiedProblem["kind"], number> = { missing: 0, false: 0, malformed: 0, "no section": 0 };
  let sections: number = 0;
  let errors: number = 0;
  for (const file of files) {
    const inspection: ISatisfiedInspection = inspectSatisfiedLines(fs.readFileSync(path.join(base, file), "utf8"));
    sections += inspection.sections;
    errors += inspection.problems.length;
    for (const problem of inspection.problems) {
      ++totals[problem.kind];
      print(
        `${file}:${problem.line}: ${problem.heading}: ${problem.kind}${problem.text === "" ? "" : `: ${shorten(problem.text)}`}`,
      );
    }
  }
  print(
    `Satisfied lines: ${errors} errors (${Object.entries(totals)
      .map(([kind, count]: [string, number]): string => `${kind} ${count}`)
      .join(", ")}) in ${sections} sections of ${files.length} files.`,
  );
  return errors === 0;
}

/** Path of a file relative to `base`, with forward slashes on every system. */
function relative(file: string, base: string): string {
  return path.relative(base, file).split(path.sep).join("/");
}

function shorten(text: string): string {
  const characters: string[] = [...text];
  return characters.length <= EXCERPT ? text : `${characters.slice(0, EXCERPT).join("")}...`;
}
