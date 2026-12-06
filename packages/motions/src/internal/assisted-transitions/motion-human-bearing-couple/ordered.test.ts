import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { ordered } from "./ordered";

describe("ordered", () => {
  test("admits the instants in order, with the reach and back on their neighbours", () => {
    assert.doesNotThrow(() => ordered({ reach: 0.2, start: 0.5, end: 1.5, back: 1.8 }));
    assert.doesNotThrow(() => ordered({ reach: 0.5, start: 0.5, end: 1.5, back: 1.5 }));
  });

  test("refuses each instant out of order on its own axis with its feasible range", () => {
    for (const [at, axis, value, minimum, maximum] of [
      [{ reach: 0.6, start: 0.5, end: 1.5, back: 1.8 }, "reach", 0.6, null, 0.5],
      [{ reach: 0.2, start: 0.5, end: 0.5, back: 1.8 }, "to", 0.5, 0.5, null],
      [{ reach: 0.2, start: 0.5, end: 0.4, back: 1.8 }, "to", 0.4, 0.5, null],
      [{ reach: 0.2, start: 0.5, end: 1.5, back: 1.4 }, "back", 1.4, 1.5, null],
    ] as const) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => ordered(at));
      assert.ok(refusal !== null, axis);
      assert.equal(refusal.kind, "parameter");
      assert.equal(refusal.axis, axis);
      assert.equal(refusal.value, value);
      assert.deepEqual(refusal.feasible, { kind: "range", minimum, maximum, unit: "s" });
    }
  });
});
