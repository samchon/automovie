import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { worldHumanLimbGoal } from "./worldHumanLimbGoal";

/** A frame a quarter turn about +y, standing at (1, 2, 3). */
const FRAME: IAutoMovieRigidTransform = {
  position: { x: 1, y: 2, z: 3 },
  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
};

/** Whether two vectors agree to 1e-12. */
function near(got: IAutoMovieVector3, expected: IAutoMovieVector3): boolean {
  return (
    Math.abs(got.x - expected.x) < 1e-12 &&
    Math.abs(got.y - expected.y) < 1e-12 &&
    Math.abs(got.z - expected.z) < 1e-12
  );
}

test("places the point and the bend through the frame and composes the rotation", () => {
  const tilt: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(20);
  const world: IAutoMovieHumanLimbGoal = worldHumanLimbGoal(FRAME, {
    point: { x: 1, y: 0, z: 0 },
    bend: { x: 0, y: 0, z: 1 },
    rotation: tilt,
    reach: "toward",
  });
  // A quarter turn about +y carries +x to -z and +z to +x.
  assert.ok(near(world.point, { x: 1, y: 2, z: 2 }), JSON.stringify(world.point));
  assert.ok(near(world.bend, { x: 2, y: 2, z: 3 }), JSON.stringify(world.bend));
  const expected: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(FRAME.rotation, tilt);
  assert.ok(world.rotation !== undefined);
  assert.ok(AutoMovieEngineQuaternion.angle(world.rotation, expected) < 1e-9);
  // Every other field passes through untouched.
  assert.equal(world.reach, "toward");
});

test("keeps an identity frame's goal in place", () => {
  const goal = {
    point: { x: 0.25, y: 1.5, z: -0.5 },
    bend: { x: 0, y: 1, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const world: IAutoMovieHumanLimbGoal = worldHumanLimbGoal(
    { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieEngineQuaternion.identity() },
    goal,
  );
  assert.ok(near(world.point, goal.point));
  assert.ok(near(world.bend, goal.bend));
});
