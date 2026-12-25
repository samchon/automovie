import { mergeConfig } from "vitest/config";

import base from "../../config/vitest.config";

// Shipped example suites compile full multi-person human stagings; running one
// worker at a time keeps peak RSS within runner memory while each example file
// retains its own per-file time limit from the shared pool.
export default mergeConfig(base, {
  test: {
    fileParallelism: false,
    maxWorkers: 1,
  },
});
