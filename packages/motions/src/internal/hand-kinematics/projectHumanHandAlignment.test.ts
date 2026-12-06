import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { projectHumanHandAlignment } from "./projectHumanHandAlignment";

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.y - b.y) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;
}

test("maps x to the unit normal and y to the forward squared against it", () => {
  // A forward leaning into the normal keeps only its part across it.
  const q = projectHumanHandAlignment({ normal: { x: 0, y: 0, z: 2 }, forward: { x: 1, y: 0, z: 1 } })!;
  const turn = (v: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieEngineQuaternion.rotateVector(q, v);
  assert.ok(close(turn({ x: 1, y: 0, z: 0 }), { x: 0, y: 0, z: 1 }));
  assert.ok(close(turn({ x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 }));
  // A right-handed basis: z is normal x forward.
  assert.ok(close(turn({ x: 0, y: 0, z: 1 }), { x: 0, y: 1, z: 0 }));
});

test("has no basis where the forward lies along the normal", () => {
  assert.equal(projectHumanHandAlignment({ normal: { x: 0, y: 1, z: 0 }, forward: { x: 0, y: -3, z: 0 } }), undefined);
});
