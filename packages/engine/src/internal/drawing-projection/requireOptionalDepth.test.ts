import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { requireOptionalDepth } from "./requireOptionalDepth";

void test("admits null, zero and a positive depth and refuses a negative one", (): void => {
  assert.doesNotThrow(() => requireOptionalDepth(null, "view depth"));
  assert.doesNotThrow(() => requireOptionalDepth(0, "view depth"));
  assert.doesNotThrow(() => requireOptionalDepth(2.5, "view depth"));
  assert.throws(
    () => requireOptionalDepth(-1, "view depth"),
    /view depth must be null or at or above zero, but was -1/,
  );
});
