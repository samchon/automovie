import * as fs from "node:fs";
import * as path from "node:path";

import { SOURCE_ENDINGS } from "../workspace/SOURCE_ENDINGS.ts";

/** Enumerate the package's integration sources independently of Vitest selection. */
export function integrationFiles(root: string): string[] {
  const sources: string[] = fs.readdirSync(path.join(root, "src"), { recursive: true, encoding: "utf8" });
  return sources
    .filter((file: string): boolean =>
      SOURCE_ENDINGS.some((ending: string): boolean => file.endsWith(`.integration.test.${ending}`)))
    .map((file: string): string => `src/${file.replaceAll(path.sep, "/")}`)
    .sort((left: string, right: string): number => left < right ? -1 : left > right ? 1 : 0);
}
