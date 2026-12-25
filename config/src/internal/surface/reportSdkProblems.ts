import type { Project } from "typescript/sync";

import { readSdkProject } from "../program/readSdkProject.ts";
import { inspectSdkPackages } from "./inspectSdkPackages.ts";

/** Print the public surface of every SDK package and its problems. */
export function reportSdkProblems(args: readonly string[]): void {
  const root: string = process.cwd();
  const built: boolean = args.includes("--declarations");
  const errors: string[] = readSdkProject(
    root,
    built ? "tsconfig.sdk-build.json" : "tsconfig.sdk.json",
    (project: Project): string[] =>
      inspectSdkPackages(project, root, built, args.includes("--inventory")),
  );
  for (const error of errors) console.error(error);
  if (errors.length !== 0) process.exitCode = 1;
}
