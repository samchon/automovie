import type { ViteUserConfig } from "vitest/config";

import { buildCasesConfig } from "#config/internal/ledger/buildCasesConfig";

/**
 * Build the configuration of a package's heavy case suites, which `playCases`
 * plays.
 *
 * @param include The suites' files.
 */
export function createCasesConfig(
  include: readonly string[],
  root: string = process.cwd(),
): ViteUserConfig {
  return buildCasesConfig(include, root);
}
