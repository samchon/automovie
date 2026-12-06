import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { qclose } from "../../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareGoal } from "./prepareGoal";

const identity = AutoMovieEngineQuaternion.identity();
const quarter = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
const origin = { position: { x: 0, y: 0, z: 0 }, rotation: identity } as never;

test("carries the goal's point and bend rigidly and turns its rotation, keeping the rest", () => {
  const goal = { point: { x: 1, y: 1, z: 0 }, bend: { x: 0, y: 1, z: 1 }, rotation: identity, planted: true };
  const carried = prepareGoal(goal, origin)({ position: { x: 0, y: 0, z: 0 }, rotation: quarter } as never, quarter);
  assert.ok(vclose(carried.point, { x: 0, y: 1, z: -1 }, 1e-12));
  assert.ok(vclose(carried.bend!, { x: 1, y: 1, z: 0 }, 1e-12));
  assert.ok(qclose(carried.rotation!, quarter, 1e-15));
  assert.equal(carried.planted, true);
});

test("adds no rotation to a goal without one", () => {
  const carried = prepareGoal({ point: { x: 0, y: 0, z: 0 }, bend: { x: 0, y: 0, z: 1 } }, origin)(origin, quarter);
  assert.equal("rotation" in carried, false);
});
