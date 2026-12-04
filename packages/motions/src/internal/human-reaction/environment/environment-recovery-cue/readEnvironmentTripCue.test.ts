import { assert, test } from "../../../../../../../test/src/support/unit";
import { readEnvironmentTripCue } from "./readEnvironmentTripCue";

test("admits contact at the boundary only while the foot swings forward", () => {
  const cue = readEnvironmentTripCue("step", 0.025, 0.5, 90);
  assert.equal(cue.source, "step");
  assert.ok(Math.abs(cue.severity - 0.14) < 1e-12);
  assert.ok(Math.abs(cue.direction.x - 1) < 1e-12);
  assert.equal(cue.direction.y, 0);
  assert.ok(Math.abs(cue.direction.z) < 1e-12);
  assert.throws(() => readEnvironmentTripCue("step", 0.026, 0.5, 90), {
    kind: "parameter",
    axis: "obstacle",
    value: "step",
  });
  assert.throws(() => readEnvironmentTripCue("step", 0.025, 0.02, 90), {
    kind: "parameter",
    axis: "obstacle",
    value: "step",
  });
});
