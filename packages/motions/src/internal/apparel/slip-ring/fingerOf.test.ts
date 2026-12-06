import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fingerOf } from "./fingerOf";

describe("fingerOf", () => {
  test("pairs each finger's proximal bone with its own side's tip socket", () => {
    assert.deepEqual(fingerOf(true, "index"), { base: "leftIndexProximal", tip: "indexTipLeft" });
    assert.deepEqual(fingerOf(false, "index"), { base: "rightIndexProximal", tip: "indexTipRight" });
    assert.deepEqual(fingerOf(true, "middle"), { base: "leftMiddleProximal", tip: "middleTipLeft" });
    assert.deepEqual(fingerOf(false, "middle"), { base: "rightMiddleProximal", tip: "middleTipRight" });
    assert.deepEqual(fingerOf(true, "ring"), { base: "leftRingProximal", tip: "ringTipLeft" });
    assert.deepEqual(fingerOf(false, "ring"), { base: "rightRingProximal", tip: "ringTipRight" });
    assert.deepEqual(fingerOf(true, "little"), { base: "leftLittleProximal", tip: "littleTipLeft" });
    assert.deepEqual(fingerOf(false, "little"), { base: "rightLittleProximal", tip: "littleTipRight" });
  });
});
