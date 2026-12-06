import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { sign } from "./sign";

const state = (reverse: boolean) => ({ distance: 0, curvature: 0, grade: 0, reverse, speed: 1 });

describe("sign", () => {
  test("is -1 only for a signed read in reverse", () => {
    assert.equal(sign(state(true), true), -1);
    assert.equal(sign(state(true), false), 1);
    assert.equal(sign(state(false), true), 1);
    assert.equal(sign(state(false), false), 1);
  });
});
