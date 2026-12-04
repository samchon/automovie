import { assert, test } from "../../../../../../../test/src/support/unit";
import { readEnvironmentSlipCue } from "./readEnvironmentSlipCue";

test("uses horizontal friction shortfall and falls back to heading at the slide threshold", () => {
  const load = { x: 3, y: 100, z: 4 };
  const boundary = readEnvironmentSlipCue("floor", load, { x: 0.02, y: 20, z: 0 }, 0.25, 0.5, 0);
  assert.equal(boundary.source, "floor");
  assert.ok(Math.abs(boundary.severity - 0.45) < 1e-12);
  assert.deepEqual(boundary.direction, { x: 0, y: 0, z: 1 });

  const moving = readEnvironmentSlipCue("floor", load, { x: -0.03, y: 20, z: 0 }, 0.25, 0.5, 0);
  assert.deepEqual(moving.direction, { x: -1, y: 0, z: 0 });
  assert.throws(() => readEnvironmentSlipCue("floor", load, { x: 0, y: 0, z: 0 }, 0.5, 0.5, 0), {
    kind: "parameter",
    axis: "coefficient",
    value: 0.5,
  });
});
