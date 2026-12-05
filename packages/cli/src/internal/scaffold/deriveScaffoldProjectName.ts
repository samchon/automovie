import * as path from "node:path";
import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";

/** Derive a package name from a target directory. */
export function deriveScaffoldProjectName(targetDir: string): string {
  const name: string = path
    .basename(targetDir)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .slice(0, NPM_NAME_LIMIT)
    .replace(/^[-._]+|[-.]+$/g, "");
  return name.length === 0 ? AutoMovieCliScaffold.DEFAULT_PROJECT_NAME : name;
}

/**
 * Longest package name npm accepts.
 */
const NPM_NAME_LIMIT: number = 214;
