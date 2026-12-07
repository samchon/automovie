import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { lieDownRollSide } from "./lieDownRollSide";

describe("lieDownRollSide", () => {
  test("rolls a lateral lie to its named side and no other position", () => {
    for (const [position, side] of [
      ["lateralLeft", "left"],
      ["lateralRight", "right"],
      ["supine", undefined],
      ["prone", undefined],
      ["sitLong", undefined],
      ["sitCrossed", undefined],
      ["sitSide", undefined],
    ] as const)
      assert.equal(lieDownRollSide({ position }), side, position);
  });
});
