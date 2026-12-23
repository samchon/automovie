import type { ITtscLintConfig } from "@ttsc/lint";

import { PRODUCTION_LINT } from "../internal/lint/PRODUCTION_LINT";

/** Lint settings a production takes from its installed version. */
export namespace AutoMovieCliLint {
  /**
   * Correctness and formatting rules for the source of a production or of a
   * whole workspace, for a `lint.config.ts` to export or to spread beside the
   * project's own settings.
   */
  export const PRESET: ITtscLintConfig = PRODUCTION_LINT;
}
