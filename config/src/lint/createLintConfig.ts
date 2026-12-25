import type { ITtscLintConfig } from "@ttsc/lint";
import * as path from "node:path";

import { buildLintConfig } from "../internal/lint/buildLintConfig.ts";
import type { IWorkspaceMember } from "../internal/workspace/IWorkspaceMember";
import { findWorkspaceRoot } from "../internal/workspace/findWorkspaceRoot.ts";
import { readWorkspaceMembers } from "../internal/workspace/readWorkspaceMembers.ts";
import type { ICreateLintConfigOptions } from "./ICreateLintConfigOptions";

/**
 * Builds the shared correctness and declaration lint rules for workspace source
 * files.
 *
 * Documentation mode checks only the source tree next to the calling project's
 * lint config. Each imported workspace package checks its own source tree.
 *
 * The members and which of them are published come from the workspace above
 * the linted member. The lint tool evaluates a config in a temporary working
 * folder, so the member's folder is stated.
 *
 * `pnpm format` applies the format block through `ttsc format`; checks report
 * no format diagnostics.
 *
 * @param folder The absolute folder of the linted member, `__dirname` in its
 *   lint config.
 */
export function createLintConfig(
  folder: string,
  options?: ICreateLintConfigOptions,
): ITtscLintConfig {
  const root: string = findWorkspaceRoot(folder);
  const members: IWorkspaceMember[] = readWorkspaceMembers(root);
  const current: string = path.relative(root, folder).split(path.sep).join("/");
  if (
    !members.some((member: IWorkspaceMember): boolean => member.folder === current)
  )
    throw new Error(`${folder} is no member of the workspace ${root}.`);
  return buildLintConfig(options, members, current);
}
