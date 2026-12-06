import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frameQuadrupedFootingPlane } from "./frameQuadrupedFootingPlane";

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z)) <= 1e-12;
}

describe("frameQuadrupedFootingPlane", (): void => {
  test("keeps a level plane's frame a pure shift to its origin", (): void => {
    const { normal, frame } = frameQuadrupedFootingPlane({
      origin: { x: 1, y: 0.5, z: -2 },
      slope: { x: 0, z: 0 },
    });
    assert.ok(near(normal, { x: 0, y: 1, z: 0 }));
    assert.ok(near(AutoMovieArchetypeFrame.point(frame, { x: 1, y: 0.5, z: -2 }), { x: 0, y: 0, z: 0 }));
    assert.ok(near(AutoMovieArchetypeFrame.point(frame, { x: 3, y: 0.75, z: 4 }), { x: 2, y: 0.25, z: 6 }));
  });

  test("tilts the normal against each rise and levels the plane in its frame", (): void => {
    // Rises of 3/4 along X and 0 along Z: the normal is (-3/4, 1, 0) / (5/4).
    const plane = { origin: { x: 0, y: 1, z: 0 }, slope: { x: 0.75, z: 0 } };
    const { normal, frame } = frameQuadrupedFootingPlane(plane);
    assert.ok(near(normal, { x: -0.6, y: 0.8, z: 0 }));
    assert.ok(near(AutoMovieEngineQuaternion.rotateVector(frame.rotation, normal), { x: 0, y: 1, z: 0 }));
    // A point on the plane stands at height zero; one a metre along the
    // normal stands at height one.
    for (const [x, z] of [
      [2, 0],
      [-1, 3],
    ] as const) {
      const on: IAutoMovieVector3 = { x, y: 1 + 0.75 * x, z };
      assert.ok(Math.abs(AutoMovieArchetypeFrame.point(frame, on).y) <= 1e-12, `${x}, ${z}`);
      const off: IAutoMovieVector3 = { x: on.x + normal.x, y: on.y + normal.y, z: on.z + normal.z };
      assert.ok(Math.abs(AutoMovieArchetypeFrame.point(frame, off).y - 1) <= 1e-12, `${x}, ${z}`);
    }
  });
});
