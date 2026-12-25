import fs from "node:fs";

import { inspectSatisfiedLines } from "./inspectSatisfiedLines.ts";

/** Print the faulty sections of every statement below a folder. */
export function reportSatisfiedLines(folder: string): void {
  const files: string[] = fs
    .readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((file: string): boolean => file.endsWith(".md"))
    .map((file: string): string => `${folder}/${file.replaceAll("\\", "/")}`)
    .sort((a: string, b: string): number => (a < b ? -1 : 1));
  const problems: string[] = files.flatMap((file: string): string[] =>
    inspectSatisfiedLines(fs.readFileSync(file, "utf8")).map(
      (problem: string): string => `${file}:${problem}`,
    ),
  );
  for (const problem of problems) console.log(problem);
  console.log(
    `${problems.length} problems in ${files.length} files below ${folder}`,
  );
  if (problems.length !== 0 || files.length === 0) process.exitCode = 1;
}
