import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { assertRenderRequestKeys } from "./assertRenderRequestKeys";

describe("assertRenderRequestKeys", () => {
  test("admits the subject and its passes, or no key", () => {
    assert.doesNotThrow(() => assertRenderRequestKeys(["subject", "passes"]));
    assert.doesNotThrow(() => assertRenderRequestKeys([]));
  });

  test("refuses the first key a render does not use", () => {
    for (const key of ["at", "views"])
      assert.throws(() => assertRenderRequestKeys(["subject", key, "round"]), {
        message: `Render draws a subject's whole clock through its own camera; the request key --${key} does not apply, only --subject and --passes`,
      });
  });
});
