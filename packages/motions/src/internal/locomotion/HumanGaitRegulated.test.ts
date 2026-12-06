import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanGaitRegulated } from "./HumanGaitRegulated";

const TO = { x: 0, y: 0, z: 3.048 };

describe("HumanGaitRegulated", () => {
  test("marches TC 3-21.5 quick time on a 30-inch pace without a regulation", () => {
    assert.deepEqual(HumanGaitRegulated({ to: TO }), { cadence: 120, step: 0.762 });
  });

  test("reads the regulation's named time, or its first", () => {
    assert.deepEqual(HumanGaitRegulated({ to: TO, regulation: "british1792" }), {
      cadence: 75,
      step: 0.762,
    });
    assert.deepEqual(HumanGaitRegulated({ to: TO, regulation: "british1792", time: "quickest" }), {
      cadence: 120,
      step: 0.762,
    });
    assert.deepEqual(HumanGaitRegulated({ to: TO, regulation: "french1791", time: "accelerated" }), {
      cadence: 100,
      step: 0.65,
    });
    assert.deepEqual(HumanGaitRegulated({ to: TO, regulation: "us2021", time: "double" }), {
      cadence: 180,
      step: 0.762,
    });
  });

  test("refuses a time the regulation does not prescribe, naming those it does", () => {
    let refused: unknown;
    try {
      HumanGaitRegulated({ to: TO, regulation: "french1791", time: "quick" });
    } catch (error: unknown) {
      refused = error;
    }
    assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
    assert.deepEqual(
      [refused.axis, refused.value, refused.feasible],
      ["time", "quick", { kind: "alternatives", values: ["ordinary", "accelerated"] }],
    );
  });
});
