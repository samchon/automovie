import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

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
    const hit = castPhysicalShapeRay(field.read, { x: -3, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, 10, 1e-5)!;
    assert.deepEqual(hit.point, { x: -1, y: 0, z: 0 });
    assert.deepEqual(hit.sample.at, hit.point);
    assert.ok(Math.abs(hit.normal.x + 1) <= 1e-9 && Math.abs(hit.normal.y) <= 1e-12 && Math.abs(hit.normal.z) <= 1e-12);
    // Two reads to march, then six for the central difference.
    assert.equal(field.reads(), 8);
  });

  it("returns the centre sample and a zero normal when the field has no gradient", () => {
    const field = ball();
    const origin = { x: 0, y: 0, z: 0 };
    const hit = castPhysicalShapeRay(field.read, origin, { x: 1, y: 0, z: 0 }, 1, 1e-5);
    assert.deepEqual(hit, { point: origin, normal: origin, sample: { distance: -1, at: origin } });
    assert.equal(field.reads(), 7);
  });

  it("hits at once from inside", () => {
    const hit = castPhysicalShapeRay(ball().read, { x: 0, y: 0.5, z: 0 }, { x: 0, y: 0, z: 1 }, 1, 1e-5)!;
    assert.deepEqual(hit.point, { x: 0, y: 0.5, z: 0 });
    assert.ok(hit.sample.distance < 0);
  });

  it("refuses a surface beyond its reach", () => {
    assert.equal(castPhysicalShapeRay(ball().read, { x: -3, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 1.5, 1e-5), undefined);
  });

  it("misses a ray that passes the ball, within the reach", () => {
    const field = ball();
    assert.equal(castPhysicalShapeRay(field.read, { x: -3, y: 1.5, z: 0 }, { x: 1, y: 0, z: 0 }, 6, 1e-5), undefined);
  });

  it("follows a grazing ray to the wall behind the ball", () => {
    // Passes the ball 2e-5 m above it, where the steps shrink to 2e-5 m; the wall stands at x = 5.
    const read = (p: IAutoMovieVector3): { distance: number } => ({ distance: Math.min(Math.hypot(p.x, p.y, p.z) - 1, 5 - p.x) });
    const hit = castPhysicalShapeRay(read, { x: -3, y: 1 + 2e-5, z: 0 }, { x: 1, y: 0, z: 0 }, 100, 1e-5)!;
    assert.ok(Math.abs(hit.point.x - 5) <= 1e-5);
    assert.ok(Math.abs(hit.normal.x + 1) <= 1e-9);
  });

  it("reads a grain of a hundredth of a millimetre at the tolerance its caller states", () => {
    const read = (p: IAutoMovieVector3): { distance: number } => ({ distance: Math.hypot(p.x, p.y, p.z) - 1e-5 });
    const hit = castPhysicalShapeRay(read, { x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 2, 1e-9)!;
    assert.ok(Math.abs(hit.point.x + 1e-5) <= 1e-9);
  });
});
