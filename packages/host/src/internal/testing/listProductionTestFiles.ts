import { AutoMovieGeometryText } from "@automovie/geometry";
import * as fs from "node:fs";
import * as path from "node:path";

import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import { readProductionSettings } from "../production/readProductionSettings";

/**
 * List a production's test files as paths from its root, with `/` separators
 * and in code-unit order, so every platform runs them in one order.
 *
 * The production names them by glob patterns in `automovie.tests` of its
 * `package.json`. Declaration files and installed packages hold no tests.
 */
export function listProductionTestFiles(root: string): string[] {
  const patterns: readonly string[] = readPatterns(root);
  const files: string[] = [
    ...new Set(
      fs
        .globSync(patterns, {
          cwd: root,
          exclude: [
            "**/node_modules",
            "**/node_modules/**",
            "**/*.d.{ts,mts,cts}",
          ],
        })
        .filter((file: string): boolean =>
          fs.statSync(path.join(root, file)).isFile(),
        )
        .map((file: string): string => file.split(path.sep).join("/")),
    ),
  ].sort(AutoMovieGeometryText.compareCodeUnits);
  for (const file of files)
    if (!isProductionCheckPathWithin(root, path.join(root, file)))
      throw new Error(
        `automovie.tests finds ${file}, which is outside the production.`,
      );
  if (files.length === 0)
    throw new Error(
      `No test file matches ${patterns.join(", ")} in ${root}. Add a test, or set automovie.tests in package.json to the patterns of the test files.`,
    );
  return files;
}

function readPatterns(root: string): readonly string[] {
  const { tests } = readProductionSettings(root);
  if (tests === undefined) return DEFAULT_PATTERNS;
  if (
    !Array.isArray(tests) ||
    tests.length === 0 ||
    !tests.every(
      (pattern: unknown): pattern is string =>
        typeof pattern === "string" && pattern.trim() !== "",
    )
  )
    throw new Error(
      `${path.join(root, "package.json")}: automovie.tests must be a list of glob patterns.`,
    );
  return tests;
}

/** Where the scaffold writes tests, for a production that names no patterns. */
const DEFAULT_PATTERNS: readonly string[] = ["test/features/**/test_*.ts"];
