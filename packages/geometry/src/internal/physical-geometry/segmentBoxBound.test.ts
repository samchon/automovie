import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { segmentBoxBound } from "./segmentBoxBound";

const UNIT: IAutoMoviePhysicalShapeBounds.IResult = {
  min: { x: 0, y: 0, z: 0 },
  max: { x: 1, y: 1, z: 1 },
};

describe("segmentBoxBound", () => {
  test("is the boxes' distance less the slack when they are apart", () => {
    // The segment's box spans x 4..5, y 5..9, z 0..1: gaps 3 and 4, so 5.
    assert.equal(
      segmentBoxBound(UNIT, { x: 4, y: 5, z: 0 }, { x: 5, y: 9, z: 1 }),
      5 - weldDistance(5 + 9),
    );
  });

  test("reads the segment's box whatever the order of its ends", () => {
    assert.equal(
      segmentBoxBound(UNIT, { x: 5, y: 9, z: 1 }, { x: 4, y: 5, z: 0 }),
      5 - weldDistance(5 + 9),
    );
  });

  test("is negative infinity where the boxes meet, touching included", () => {
    assert.equal(
      segmentBoxBound(UNIT, { x: -1, y: 0.5, z: 0.5 }, { x: 2, y: 0.5, z: 0.5 }),
      -Infinity,
    );
    assert.equal(
      segmentBoxBound(UNIT, { x: 1, y: 2, z: 0 }, { x: 1, y: 1, z: 0 }),
      -Infinity,
    );
  });

  test("lies below the true distance from a segment beside the box", () => {
    // A diagonal segment whose box clears the unit box by 2 on x: the
    // segment's own nearest point lies at least 2 away.
    const bound: number = segmentBoxBound(
      UNIT,
      { x: 3, y: -4, z: 0.5 },
      { x: 7, y: 6, z: 0.5 },
    );
    assert.equal(bound, 2 - weldDistance(2 + 7));
    assert.ok(bound < 2);
  });

  test("stays below the distance at any size and place", () => {
    for (const size of [1e-4, 1, 1e4]) for (const away of [0, 1e4]) {
      const at = (x: number, y: number, z: number) => ({ x: away + size * x, y: away + size * y, z: away + size * z });
      const bound: number = segmentBoxBound({ min: at(0, 0, 0), max: at(1, 1, 1) }, at(3, 0, 0), at(3, 1, 0));
      assert.ok(bound < 2 * size && bound > 1.99 * size, size + " at " + away);
    }
  });

  test("keeps a zero-length segment and never exceeds an independent point-to-box distance", (): void => {
    const point = { x: 3, y: 0.5, z: 0.5 };
    // Zero-length segment: distance to the unit box is 2 on x; the bound is strictly below it.
    const bound: number = segmentBoxBound(UNIT, point, point);
    assert.ok(bound <= 2 && bound > 1.99, `zero-length bound ${bound}`);
    // Independent distance from a diagonal segment to the unit box at many scales and places.
    for (const scale of [1e-3, 1, 1e3])
      for (const shift of [0, 1e3]) {
        const boxMin = { x: shift, y: shift, z: shift };
        const boxMax = { x: shift + scale, y: shift + scale, z: shift + scale };
        const a = { x: shift + 3 * scale, y: shift - 4 * scale, z: shift + 0.5 * scale };
        const b = { x: shift + 7 * scale, y: shift + 6 * scale, z: shift + 0.5 * scale };
        const lower: number = segmentBoxBound({ min: boxMin, max: boxMax }, a, b);
        // Independent closest distance from the represented segment endpoints and nearest
        // box corner (boxMax.x, boxMin.y, boxMin.z): |cross(b-a, corner-a)| / |b-a| in x/y.
        // This uses the represented coordinates rather than an ideal scaled expression.
        const corner = { x: boxMax.x, y: boxMin.y, z: boxMin.z };
        const dx: number = b.x - a.x;
        const dy: number = b.y - a.y;
        const cross: number = Math.abs(dx * (corner.y - a.y) - dy * (corner.x - a.x));
        const segmentLength: number = Math.hypot(dx, dy);
        const exact: number = cross / segmentLength;
        // Conservative rounding: four coordinate differences each err by at most
        // 2*EPS*reach (reach = largest represented coordinate); cross products and their
        // difference add at most 16*EPS*reach*distance scale, and hypot/division add
        // 16*EPS*distance. This absolute budget scales with the represented coordinates.
        const reach: number = Math.max(
          Math.abs(a.x), Math.abs(a.y), Math.abs(a.z),
          Math.abs(b.x), Math.abs(b.y), Math.abs(b.z),
          Math.abs(corner.x), Math.abs(corner.y), Math.abs(corner.z),
        );
        const exactRounding: number = 64 * Number.EPSILON * reach + 16 * Number.EPSILON * exact;
        assert.ok(lower <= exact + exactRounding, `bound ${lower} exceeds exact ${exact} + ${exactRounding}`);
        // The midpoint is only an upper estimate (clearance 4*scale); a wrong 3.5*scale bound would pass it.
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
        const clearance = (p: { x: number; y: number; z: number }): number => Math.hypot(
          Math.max(boxMin.x - p.x, 0, p.x - boxMax.x),
          Math.max(boxMin.y - p.y, 0, p.y - boxMax.y),
          Math.max(boxMin.z - p.z, 0, p.z - boxMax.z),
        );
        assert.ok(clearance(mid) > exact, `midpoint clearance ${clearance(mid)} vs exact ${exact}`);
      }
  });
});
