import type { ViteUserConfig } from "vitest/config";

import { buildUnitConfig } from "../internal/ledger/buildUnitConfig.ts";

/**
 * Build the Vitest configuration for the package at `root`.
 *
 * With `UNIT_LEDGER` naming a folder, the run also records every verdict, heap
 * use and worker death under the package's name in it.
 *
 * @param limitMs Milliseconds after which a test counts as hanging. A package
 * states it only for a test known to take longer than the shared limit.
 */
export function createVitestConfig(
  root: string = process.cwd(),
  limitMs?: number,
): ViteUserConfig {
  return buildUnitConfig(root, limitMs);
}
