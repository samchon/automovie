import type { ViteUserConfig } from "vitest/config";

import { createVitestConfig } from "../../vitest/createVitestConfig.ts";

/** The Vitest configuration of the package whose folder the run starts in, which `vitest.config.ts` hands to Vitest. */
export const UNIT_CONFIG: ViteUserConfig = createVitestConfig();
