import type { ViteUserConfig } from "vitest/config";

import { createVitestConfig } from "./src/vitest/createVitestConfig.ts";

/** Load the shared test settings for Config itself. */
export const vitestConfig: ViteUserConfig = createVitestConfig();
