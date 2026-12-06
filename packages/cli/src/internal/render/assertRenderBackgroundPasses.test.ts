import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { assertRenderBackgroundPasses } from "./assertRenderBackgroundPasses";

describe("assertRenderBackgroundPasses", () => {
  test("admits guide passes over the scene and a transparent render without them", () => {
    assert.doesNotThrow(() => assertRenderBackgroundPasses("scene", ["depth", "normal"]));
    assert.doesNotThrow(() => assertRenderBackgroundPasses("transparent", []));
  });

  test("refuses guide passes on a transparent render", () => {
    assert.throws(() => assertRenderBackgroundPasses("transparent", ["depth"]), {
      message:
        "Render --background transparent draws the beauty layer alone; guide passes keep their own black background, so --passes does not apply",
    });
  });
});
