import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildingFrame } from "./buildingFrame";

test("defaults to an identity rotation with unit scale at the origin given", (): void => {
  const frame = buildingFrame({ x: 1, y: 2, z: 3 });
  assert.deepEqual(frame.translation, { x: 1, y: 2, z: 3 });
  assert.deepEqual(frame.rotation, AutoMovieEngineQuaternion.identity());
  assert.deepEqual(frame.scale, { x: 1, y: 1, z: 1 });
});

test("keeps an explicit rotation with unit scale", (): void => {
  const half = { x: 0, y: 1, z: 0, w: 0 };
  const frame = buildingFrame({ x: 0, y: 0, z: 0 }, half);
  assert.deepEqual(frame.rotation, half);
  assert.deepEqual(frame.scale, { x: 1, y: 1, z: 1 });
});
