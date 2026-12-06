import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanContactFreedomAcross } from "./humanContactFreedomAcross";

function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

test("completes a unit normal to a right-handed orthonormal frame", (): void => {
  for (const n of [
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: 1, y: 0, z: 0 },
    { x: 0.6, y: 0, z: 0.8 },
    { x: 0.95, y: Math.sqrt(1 - 0.95 * 0.95), z: 0 },
  ]) {
    const [first, second] = humanContactFreedomAcross(n);
    assert.ok(Math.abs(dot(first, first) - 1) < 1e-12);
    assert.ok(Math.abs(dot(second, second) - 1) < 1e-12);
    for (const [a, b] of [[first, n], [second, n], [first, second]] as const)
      assert.ok(Math.abs(dot(a, b)) < 1e-12);
    // n × first = second, so (first, second, n) is right-handed.
    assert.ok(
      Math.abs(
        dot(
          {
            x: first.y * second.z - first.z * second.y,
            y: first.z * second.x - first.x * second.z,
            z: first.x * second.y - first.y * second.x,
          },
          n,
        ) - 1,
      ) < 1e-12,
    );
  }
});

test("crosses with the world x axis until the normal lies within about 26 degrees of it", (): void => {
  assert.deepEqual(humanContactFreedomAcross({ x: 0, y: 1, z: 0 })[0], { x: 0, y: 0, z: -1 });
  assert.deepEqual(humanContactFreedomAcross({ x: 1, y: 0, z: 0 })[0], { x: 0, y: 0, z: 1 });
});
