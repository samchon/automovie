import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { graspPlacement } from "./graspPlacement";

test("prefers the grasp nearest the declared one by a hundredth per degree", () => {
  const wrist = { point: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const placed = graspPlacement(-30, 15, wrist);
  assert.equal(placed.wrist, wrist);
  assert.equal(placed.turn, -30);
  assert.equal(placed.tilt, 15);
  assert.ok(Math.abs(placed.preference - 0.45) < 1e-15);
  assert.equal(graspPlacement(0, 0, wrist).preference, 0);
});
