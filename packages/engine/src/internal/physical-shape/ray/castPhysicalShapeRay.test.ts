import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { castPhysicalShapeRay } from "./castPhysicalShapeRay";

/** A unit ball's signed distance, with a read counter as the sample's metadata. */
function ball(): { read: (p: IAutoMovieVector3) => { distance: number; at: IAutoMovieVector3 }; reads: () => number } {
  let reads: number = 0;
  return {
    read: (p) => {
      ++reads;
      return { distance: Math.hypot(p.x, p.y, p.z) - 1, at: p };
    },
    reads: () => reads,
  };
}

describe("castPhysicalShapeRay", () => {
  it("reaches a ball's surface in one exact step along its axis, with the outward normal", () => {
    const field = ball();
    const hit = castPhysicalShapeRay(field.read, { x: -3, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, 10)!;
    assert.deepEqual(hit.point, { x: -1, y: 0, z: 0 });
    assert.deepEqual(hit.sample.at, hit.point);
    assert.ok(Math.abs(hit.normal.x + 1) <= 1e-9 && Math.abs(hit.normal.y) <= 1e-12 && Math.abs(hit.normal.z) <= 1e-12);
    // Two reads to march, then six for the central difference.
    assert.equal(field.reads(), 8);
  });

  it("hits at once from inside", () => {
    const hit = castPhysicalShapeRay(ball().read, { x: 0, y: 0.5, z: 0 }, { x: 0, y: 0, z: 1 }, 1)!;
    assert.deepEqual(hit.point, { x: 0, y: 0.5, z: 0 });
    assert.ok(hit.sample.distance < 0);
  });

  it("refuses a surface beyond its reach", () => {
    assert.equal(castPhysicalShapeRay(ball().read, { x: -3, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 1.5), undefined);
  });

  it("misses a ray that passes the ball, within the reach", () => {
    const field = ball();
    assert.equal(castPhysicalShapeRay(field.read, { x: -3, y: 1.5, z: 0 }, { x: 1, y: 0, z: 0 }, 6), undefined);
  });

  it("stops after its step budget on a grazing ray", () => {
    const field = ball();
    // Tangent to the ball at (0, 1 + 2e-5, 0): each step shrinks but never reaches the tolerance.
    assert.equal(castPhysicalShapeRay(field.read, { x: -3, y: 1 + 2e-5, z: 0 }, { x: 1, y: 0, z: 0 }, 1e9), undefined);
    assert.equal(field.reads(), 64);
  });
});
