import type { Project } from "typescript/sync";

import { readSdkProject } from "../program/readSdkProject.ts";
import { sweepPackage } from "./sweepPackage.ts";

/** Sweep the packages that the arguments name and set the exit code. */
export function sweepPackages(args: readonly string[]): void {
  const root: string = process.cwd();
  const names: string[] = args.filter(
    (arg: string): boolean => !arg.startsWith("--"),
  );
  if (names.length === 0)
    throw new Error("Name at least one package folder below packages/.");
  const codes: number[] = readSdkProject(
    root,
    "tsconfig.sdk.json",
    (project: Project): number[] =>
      names.map((name: string): number =>
        sweepPackage(project, root, name, args.includes("--apply")),
      ),
  );
  process.exitCode = Math.max(...codes);
}
