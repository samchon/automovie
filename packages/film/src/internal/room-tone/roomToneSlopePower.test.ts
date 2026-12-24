import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRoomToneSlope } from "./IRoomToneSlope";
import { roomToneSlopePower } from "./roomToneSlopePower";

/** H(z) = (1 + z⁻¹) / (1 − z⁻¹ / 2): 4 at 0 and 0 at half the rate. */
const SECTION: IRoomToneSlope = { b0: 1, b1: 1, a1: -0.5 };

describe("roomToneSlopePower", (): void => {
  test("no section passes everything", (): void => {
    assert.equal(roomToneSlopePower([], 1), 1);
  });

  test("sections in a row multiply", (): void => {
    assert.equal(roomToneSlopePower([SECTION], 0), 16);
    assert.equal(roomToneSlopePower([SECTION, SECTION], 0), 256);
    assert.equal(roomToneSlopePower([SECTION], Math.PI), 0);
  });
});
