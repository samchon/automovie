import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { aimPreparedPoint } from "./aimPreparedPoint";

test("meets the sphere of the radius along the axis from the offset", () => {
  assert.deepEqual(aimPreparedPoint({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 2), { x: 2, y: 0, z: 0 });
  const point = aimPreparedPoint({ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, 2);
  assert.ok(Math.abs(point.x - Math.sqrt(3)) < 1e-15);
  assert.equal(point.y, 1);
  assert.ok(Math.abs(AutoMovieEngineVector3.length(point) - 2) < 1e-15);
});

test("takes the far crossing from an offset inside the sphere, behind or ahead", () => {
  const axis = { x: 0, y: 0, z: 1 };
  for (const z of [-1.5, 0, 1.5]) {
    const point = aimPreparedPoint({ x: 0.5, y: 0, z }, axis, 2);
    assert.ok(point.z > z);
    assert.ok(Math.abs(AutoMovieEngineVector3.length(point) - 2) < 1e-12);
  }
});

test("falls back to the axis when the line misses the sphere", () => {
  const axis = { x: 1, y: 0, z: 0 };
  assert.equal(aimPreparedPoint({ x: 0, y: 3, z: 0 }, axis, 2), axis);
});
