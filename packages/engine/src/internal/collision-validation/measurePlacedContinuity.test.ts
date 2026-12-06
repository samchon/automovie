import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieTransform } from "@automovie/interface";

import { measurePlacedContinuity } from "./measurePlacedContinuity";

const rest: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("measurePlacedContinuity", (): void => {
  test("routes a step to the endpoint comparison", (): void => {
    assert.deepEqual(measurePlacedContinuity({ kind: "step", path: "$", boundary: "cut" }), { success: false, type: "excluded" });
  });

  test("admits a present transform, reports a missing one and leaves no observation unsupported", (): void => {
    assert.deepEqual(measurePlacedContinuity({ kind: "transform", path: "$t" }), { success: false, type: "unsupported" });
    assert.deepEqual(
      measurePlacedContinuity({ kind: "transform", path: "$t", observation: { kind: "present", transform: rest } }),
      { success: true, violations: [] },
    );
    const missing = measurePlacedContinuity({ kind: "transform", path: "$t", observation: { kind: "missing" } });
    assert.ok(missing.success);
    assert.deepEqual(missing.violations.map(({ kind, path }) => [kind, path]), [["coverage", "$t"]]);
  });

  test("checks the holder against the custody rule", (): void => {
    assert.deepEqual(measurePlacedContinuity({ kind: "custody", path: "$c", allowed: ["hand"] }), {
      success: false,
      type: "unsupported",
    });
    assert.deepEqual(measurePlacedContinuity({ kind: "custody", path: "$c", allowed: ["hand", null], holder: null }), {
      success: true,
      violations: [],
    });
    const empty = measurePlacedContinuity({ kind: "custody", path: "$c", allowed: [], holder: "hand" });
    assert.ok(empty.success);
    assert.deepEqual(empty.violations.map(({ kind, path }) => [kind, path]), [["type", "$c.allowed"]]);
    const foreign = measurePlacedContinuity({ kind: "custody", path: "$c", allowed: [null], holder: "hand" });
    assert.ok(foreign.success);
    assert.deepEqual(foreign.violations.map(({ kind, path }) => [kind, path]), [["temporal", "$c.holder"]]);
  });
});
