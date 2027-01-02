import { createVitestConfig } from "@automovie/config";
import { mergeConfig } from "vitest/config";

export default mergeConfig(createVitestConfig(), {
  test: {
    // The type-check program verifies this declaration-only package.
    passWithNoTests: true,
  },
});
