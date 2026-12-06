import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareSlip } from "./prepareSlip";

describe("prepareSlip", () => {
  test("reads a sweep as its share of the slip", () => {
    const share = prepareSlip(20);
    assert.equal(share(5), 0.25);
    assert.equal(share(20), 1);
  });

  test("holds the share in [0, 1] beyond either end", () => {
    const share = prepareSlip(20);
    assert.equal(share(-4), 0);
    assert.equal(share(30), 1);
  });
});
