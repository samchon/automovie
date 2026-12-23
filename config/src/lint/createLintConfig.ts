import type { ITtscLintConfig } from "@ttsc/lint";

import type { ICreateLintConfigOptions } from "#config/lint/ICreateLintConfigOptions";
import { buildLintConfig } from "#config/internal/lint/buildLintConfig";

/**
 * Builds the shared correctness and declaration lint rules for workspace source
 * files.
 *
 * Documentation mode checks only the source tree next to the calling project's
 * lint config. Each imported workspace package checks its own source tree.
 *
 * `pnpm format` applies the format block through `ttsc format`; checks report
 * no format diagnostics.
 */
export function createLintConfig(
  options?: ICreateLintConfigOptions,
): ITtscLintConfig {
  return buildLintConfig(options);
}
