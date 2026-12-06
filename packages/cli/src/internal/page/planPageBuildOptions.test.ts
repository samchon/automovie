import assert from "node:assert/strict";
import { test } from "node:test";

import { planPageBuildOptions } from "./planPageBuildOptions";

void test("keeps ES2022 and strict CommonJS initialization in each page build", () => {
  const first = planPageBuildOptions();
  assert.deepEqual(first, {
    target: "es2022",
    commonjsOptions: { strictRequires: true },
  });
  assert.notEqual(first.commonjsOptions, planPageBuildOptions().commonjsOptions);
});
