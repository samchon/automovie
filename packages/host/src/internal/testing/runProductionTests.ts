import { AutoMovieGeometryText } from "@automovie/geometry";
import * as fs from "node:fs";
import * as path from "node:path";
import { performance } from "node:perf_hooks";

import type { AutoMovieHostTest } from "../../testing/AutoMovieHostTest";
import { importProductionModule } from "../production/imports/importProductionModule";

export async function runProductionTests(
  root: string,
  options: AutoMovieHostTest.IOptions,
): Promise<AutoMovieHostTest.IReport> {
  const location: string = path.join(root, "test", "features");
  const files: string[] = listTestFiles(location);
  if (files.length === 0)
    throw new Error(
      `No test file named test_*.ts under ${location}. Add a test before running the suite.`,
    );
  const selected: ReadonlySet<string> = options.select(
    files.map((file: string): string => path.basename(file)),
  );

  const started: number = performance.now();
  const failures: AutoMovieHostTest.IReport["failures"] = [];
  let executed: number = 0;
  for (const file of files) {
    if (!selected.has(path.basename(file))) continue;
    let exports: Record<string, unknown>;
    try {
      exports = await importProductionModule<Record<string, unknown>>(
        root,
        path.join(location, file),
      );
    } catch (error) {
      ++executed;
      failures.push({ name: file, error });
      options.observe?.({ name: file, failed: true, duration: null });
      continue;
    }
    for (const [name, value] of Object.entries(exports)) {
      // A module namespace is external input: only exported functions are cases.
      if (!name.startsWith("test_") || typeof value !== "function") continue;
      ++executed;
      const begin: number = performance.now();
      let failed: boolean = false;
      try {
        await (value as () => unknown)();
      } catch (error) {
        failed = true;
        failures.push({ name, error });
      }
      options.observe?.({ name, failed, duration: performance.now() - begin });
    }
  }
  if (executed === 0)
    throw new Error("The selected files exported no test functions.");

  return { executed, failures, elapsed: performance.now() - started };
}

/**
 * Return relative `test_*.ts` paths in code-unit order for
 * platform-independent execution.
 */
function listTestFiles(location: string): string[] {
  if (!fs.existsSync(location)) return [];
  return fs
    .readdirSync(location, { recursive: true, encoding: "utf8" })
    .filter((file: string): boolean => {
      const name: string = path.basename(file);
      return (
        name.startsWith("test_") &&
        name.endsWith(".ts") &&
        !name.endsWith(".d.ts")
      );
    })
    .sort(AutoMovieGeometryText.compareCodeUnits);
}
