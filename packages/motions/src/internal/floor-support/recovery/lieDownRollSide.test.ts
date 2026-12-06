import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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
