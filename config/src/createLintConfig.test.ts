import assert from "node:assert/strict";
import { test } from "node:test";

import { createLintConfig } from "./createLintConfig";

void test("limits documentation checks to the calling project's source when enabled", () => {
  const defaults = createLintConfig();
  const documented = createLintConfig({ documented: true });
  assert.equal(defaults.files, undefined);
  assert.equal(defaults.rules?.["evidence/documented"], undefined);
  assert.deepEqual(documented.files, [
    "src/**/*.ts",
    "src/**/*.tsx",
    "src/**/*.mts",
    "src/**/*.cts",
  ]);
  assert.equal(documented.rules?.["evidence/documented"], "error");
  assert.deepEqual(
    documented.rules?.["boundaries/element-types"],
    defaults.rules?.["boundaries/element-types"],
  );
});
