import type { ITtscLintConfig } from "@ttsc/lint";

import { createLintConfig } from "./src/lint/createLintConfig.ts";

/** Apply the shared rules to the Config workspace member itself. */
export const lintConfig: ITtscLintConfig = createLintConfig(__dirname);
