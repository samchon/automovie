import type { ITtscLintConfig } from "@ttsc/lint";
import * as path from "node:path";

import { createLintConfig } from "../../lint/createLintConfig.ts";

/** The lint config of this package, which its `lint.config.ts` hands to the lint tool. */
export const CONFIG_LINT: ITtscLintConfig = createLintConfig(
  path.join(__dirname, "../../.."),
);
