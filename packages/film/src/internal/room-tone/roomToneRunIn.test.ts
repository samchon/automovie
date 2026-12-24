import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { roomToneRunIn } from "./roomToneRunIn";

describe("roomToneRunIn", (): void => {
  test("counts the samples until the slowest pole falls to a millionth", (): void => {
    // 0.5^20 is the first power of 0.5 under 1e−6, 0.9^132 the first of 0.9.
    assert.equal(roomToneRunIn([{ b0: 1, b1: 0, a1: -0.5 }]), 20);
    assert.equal(roomToneRunIn([{ b0: 1, b1: 0, a1: -0.5 }, { b0: 1, b1: 0, a1: -0.9 }]), 132);
    assert.equal(roomToneRunIn([]), 0);
  });
});
