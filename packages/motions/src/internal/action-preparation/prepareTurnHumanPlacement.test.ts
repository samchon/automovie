import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareTurnHumanPlacement } from "./prepareTurnHumanPlacement";

/** A foot 1 m along +x from a centre at (0, 0.1, 2), turned 30° about +y. */
const CENTRE: IAutoMovieVector3 = { x: 0, y: 0.1, z: 2 };
const FOOT: IAutoMovieMotionHumanFoot.IPlacement = {
  ankle: { x: 1, y: 0.1, z: 2 },
  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30),
};

/** Whether two vectors agree to 1e-12. */
function near(got: IAutoMovieVector3, expected: IAutoMovieVector3): boolean {
  return (
    Math.abs(got.x - expected.x) < 1e-12 &&
    Math.abs(got.y - expected.y) < 1e-12 &&
    Math.abs(got.z - expected.z) < 1e-12
  );
}

test("keeps the foot without a turn or travel", () => {
  const placed = prepareTurnHumanPlacement(FOOT, CENTRE)(0, { x: 0, y: 0, z: 0 });
  assert.ok(near(placed.ankle, FOOT.ankle));
  assert.ok(AutoMovieEngineQuaternion.angle(placed.rotation, FOOT.rotation) < 1e-9);
});

test("swings the ankle about the centre, turns the foot with it, then travels", () => {
  const placed = prepareTurnHumanPlacement(FOOT, CENTRE)(90, { x: 0.5, y: 0, z: 0 });
  // A quarter turn about +y carries the +x arm to -z.
  assert.ok(near(placed.ankle, { x: 0.5, y: 0.1, z: 1 }), JSON.stringify(placed.ankle));
  const expected = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(120);
  assert.ok(AutoMovieEngineQuaternion.angle(placed.rotation, expected) < 1e-9);
});

test("reads each turn from the foot it was prepared with", () => {
  const turn = prepareTurnHumanPlacement(FOOT, CENTRE);
  turn(90, { x: 0, y: 0, z: 0 });
  assert.ok(near(turn(-90, { x: 0, y: 0, z: 0 }).ankle, { x: 0, y: 0.1, z: 3 }));
});
