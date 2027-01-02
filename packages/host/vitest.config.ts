import { createVitestConfig } from "@automovie/config";
import { mergeConfig } from "vitest/config";

export default mergeConfig(createVitestConfig(), {
  test: {
    // Keep the launcher's search paths out of production SDK fingerprints.
    env: { NODE_PATH: "" },
    server: {
      deps: {
        external: [/importProductionCheckEntry\.mts$/],
      },
    },
  },
});
