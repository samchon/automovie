import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { axisText } from "./axisText";

describe("axisText", (): void => {
  test("prints each component with six significant digits in x, y, z order", (): void => {
    assert.equal(axisText({ x: 1 / 3, y: 0, z: -2 }), "0.333333, 0, -2");
  });
});
