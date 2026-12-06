import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateAxes } from "./validateAxes";

describe("validateAxes", () => {
  test("accepts an orthonormal basis", () => {
    const collector = new AutoMovieEngineViolationCollector();
    validateAxes("sourceJointAxes", { spine: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } } } as never, collector);
    assert.equal(collector.items.length, 0);
  });
  test("reports a degenerate basis as a range violation under the bone's path", () => {
    const collector = new AutoMovieEngineViolationCollector();
    validateAxes("targetJointAxes", { spine: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 1, z: 0 } } } as never, collector);
    assert.ok(collector.items.length > 0);
    assert.ok(collector.items.every((v) => v.kind === "range" && v.path.startsWith("$input.targetJointAxes.spine")));
  });
});
