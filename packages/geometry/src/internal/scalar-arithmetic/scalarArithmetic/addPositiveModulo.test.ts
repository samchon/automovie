import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { addPositiveModulo } from "./addPositiveModulo";

describe("addPositiveModulo", () => {
  test("wraps a sum past the period and a whole-period offset", () => {
    assert.equal(addPositiveModulo(350, 20, 360), 10);
    assert.equal(addPositiveModulo(-10, 360, 360), 350);
  });
});
