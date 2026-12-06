import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { tracedConstructionWidths } from "./tracedConstructionWidths";

describe("tracedConstructionWidths", () => {
  test("traces folds, curvatures and phase-clocked chord tables", () => {
    assert.equal(tracedConstructionWidths({ type: "fold", radius: 1, cap: 2 }), true);
    assert.equal(tracedConstructionWidths({ type: "curvature", share: 0.5, cap: 2, end: null }), true);
    assert.equal(tracedConstructionWidths({ type: "chords", values: [1], clock: "phase" }), true);
  });

  test("leaves fixed widths and curve-clocked chord tables untraced", () => {
    assert.equal(tracedConstructionWidths({ type: "chord", value: 1 }), false);
    assert.equal(tracedConstructionWidths({ type: "station", value: 1 }), false);
    assert.equal(tracedConstructionWidths({ type: "chords", values: [1] }), false);
    assert.equal(tracedConstructionWidths({ type: "chords", values: [1], clock: "curve" }), false);
  });
});
