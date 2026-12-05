import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { ropeSkipHandle } from "./ropeSkipHandle";

import { assert, test } from "../../../../../test/src/support/unit";

const TOLERANCE: number = 1e-12;

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= TOLERANCE;
}

test("turns the barrel's +Z onto the unit grasp axis by the shortest arc", () => {
  const position: IAutoMovieVector3 = { x: 0.1, y: 1.2, z: -0.3 };
  const s: number = Math.SQRT1_2;
  for (const exit of [
    { x: 0, y: 0, z: 1 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: -1, z: 0 },
    { x: s, y: 0, z: s },
    { x: 1 / Math.sqrt(3), y: 1 / Math.sqrt(3), z: -1 / Math.sqrt(3) },
  ]) {
    const frame = ropeSkipHandle(position, exit);
    assert.equal(frame.position, position);
    const r = frame.rotation;
    assert.ok(Math.abs(Math.hypot(r.x, r.y, r.z, r.w) - 1) <= TOLERANCE, "unit");
    assert.ok(near(AutoMovieEngineQuaternion.rotateVector(r, { x: 0, y: 0, z: 1 }), exit), `${exit.x},${exit.y},${exit.z}`);
    // The shortest arc turns about an axis normal to both: no twist about Z.
    assert.ok(Math.abs(r.z) <= TOLERANCE);
  }
});

test("keeps the identity for an axis already along +Z", () => {
  assert.deepEqual(ropeSkipHandle({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }).rotation, {
    x: -0,
    y: 0,
    z: 0,
    w: 1,
  });
});

test("half-turns about X for the antiparallel axis", () => {
  const r = ropeSkipHandle({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }).rotation;
  assert.deepEqual(r, { x: 1, y: 0, z: 0, w: 0 });
  assert.ok(near(AutoMovieEngineQuaternion.rotateVector(r, { x: 0, y: 0, z: 1 }), { x: 0, y: 0, z: -1 }));
});
