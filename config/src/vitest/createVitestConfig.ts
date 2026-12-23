import type { ViteUserConfig } from "vitest/config";

import { buildUnitConfig } from "#config/internal/ledger/buildUnitConfig";

/**
 * Build the Vitest configuration for the package at `root`.
 *
 * With `UNIT_LEDGER` naming a folder, the run also records every verdict, heap
 * use and worker death under the package's name in it.
 */
export function createVitestConfig(
  root: string = process.cwd(),
): ViteUserConfig {
  return buildUnitConfig(root);
}
