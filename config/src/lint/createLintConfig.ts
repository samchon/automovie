import * as path from "node:path";
import type { ITtscLintConfig } from "@ttsc/lint";

import type { ICreateLintConfigOptions } from "./ICreateLintConfigOptions";
import { buildLintConfig } from "../internal/lint/buildLintConfig.ts";
import { findWorkspaceRoot } from "../internal/workspace/findWorkspaceRoot.ts";
import { readWorkspaceMembers } from "../internal/workspace/readWorkspaceMembers.ts";

/**
 * Builds the shared correctness and declaration lint rules for workspace source
 * files.
 *
 * Documentation mode checks only the source tree next to the calling project's
 * lint config. Each imported workspace package checks its own source tree.
 *
 * The members and which of them are published come from the workspace above
 * the working folder, which is the linted member's.
 *
 * `pnpm format` applies the format block through `ttsc format`; checks report
 * no format diagnostics.
 */
export function createLintConfig(
  options?: ICreateLintConfigOptions,
): ITtscLintConfig {
  const folder: string = process.cwd();
  const root: string = findWorkspaceRoot(folder);
  return buildLintConfig(
    options,
    readWorkspaceMembers(root),
    path.relative(root, folder).split(path.sep).join("/"),
  );
}
