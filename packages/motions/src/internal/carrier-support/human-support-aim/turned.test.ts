import assert from "node:assert/strict";
import { describe, test } from "vitest";


import { turned } from "./turned";

describe("turned", () => {
  test("sums the pelvis's, spine's and chest's twists, missing joints at zero", () => {
    assert.equal(turned({}), 0);
    assert.equal(turned({ hips: [9, 9, 1], spine: [9, 9, 2], chest: [9, 9, 4], neck: [0, 0, 8] }), 7);
  });
});
