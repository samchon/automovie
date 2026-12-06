import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { perpendicularFrame } from "./perpendicularFrame";

function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

test("frames +z with +x and +y", () => {
  const { u, v } = perpendicularFrame({ x: 0, y: 0, z: 1 });
  // sign = 1, a = -1/2, b = 0: u = (1, 0, 0) and v = (0, 1, 0).
  assert.deepEqual([u.x, u.y, u.z].map(Math.abs), [1, 0, 0]);
  assert.deepEqual([v.x, v.y, v.z].map(Math.abs), [0, 1, 0]);
  assert.equal(u.x, 1);
  assert.equal(v.y, 1);
});

test("frames -z with the sign branch, +x and -y", () => {
  const { u, v } = perpendicularFrame({ x: 0, y: 0, z: -1 });
  // sign = -1, a = 1/2, b = 0: u = (1, 0, 0) and v = (0, -1, 0).
  assert.equal(u.x, 1);
  assert.equal(v.y, -1);
  assert.equal(u.y + u.z + v.x + v.z, 0);
});

test("returns an orthonormal pair perpendicular to any unit axis", () => {
  for (const axis of [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0.6, y: 0, z: -0.8 },
    { x: 2 / 3, y: -1 / 3, z: 2 / 3 },
  ]) {
    const { u, v } = perpendicularFrame(axis);
    for (const [value, expected, label] of [
      [dot(u, axis), 0, "u.n"],
      [dot(v, axis), 0, "v.n"],
      [dot(u, v), 0, "u.v"],
      [dot(u, u), 1, "|u|^2"],
      [dot(v, v), 1, "|v|^2"],
    ] as const)
      assert.ok(nclose(value, expected, 1e-15), `${label} = ${value} for ${JSON.stringify(axis)}`);
  }
});
