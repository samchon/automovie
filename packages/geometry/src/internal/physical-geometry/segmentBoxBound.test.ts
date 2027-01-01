import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { segmentBoxBound } from "./segmentBoxBound";

const UNIT: IAutoMoviePhysicalShapeBounds.IResult = {
  min: { x: 0, y: 0, z: 0 },
  max: { x: 1, y: 1, z: 1 },
};

const floatParts = (value: number): { significand: bigint; exponent: number } => {
  if (value === 0) return { significand: 0n, exponent: 0 };
  const buffer = new ArrayBuffer(8);
  const f64 = new Float64Array(buffer);
  const u64 = new BigUint64Array(buffer);
  f64[0] = value;
  const bits = u64[0]!;
  const sign = bits >> 63n;
  const biased = Number((bits >> 52n) & 0x7ffn);
  const mantissa = bits & ((1n << 52n) - 1n);
  const significand = (biased === 0 ? mantissa : (1n << 52n) | mantissa) * (sign ? -1n : 1n);
  return { significand, exponent: biased === 0 ? -1074 : biased - 1075 };
};

const scaledBigInts = (values: readonly number[]): readonly bigint[] => {
  const parts = values.map(floatParts);
  const minimum = Math.min(...parts.map((part) => part.exponent));
  return parts.map((part) => part.significand << BigInt(part.exponent - minimum));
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
        // Exact squared comparison on a common integer grid. The nearest box point is
        // the corner (boxMax.x, boxMin.y, boxMin.z); the perpendicular foot lies on the
        // segment in that corner region (checked below), so distance^2 = cross^2 / length^2.
        const corner = { x: boxMax.x, y: boxMin.y, z: boxMin.z };
        const [lowerBig, ax, ay, bx, by, cx, cy] = scaledBigInts([
          lower, a.x, a.y, b.x, b.y, corner.x, corner.y,
        ]) as [bigint, bigint, bigint, bigint, bigint, bigint, bigint];
        const dx: bigint = bx - ax;
        const dy: bigint = by - ay;
        const ex: bigint = cx - ax;
        const ey: bigint = cy - ay;
        const lengthSquared: bigint = dx * dx + dy * dy;
        const cross: bigint = dx * ey - dy * ex;
        const dot: bigint = ex * dx + ey * dy;
        assert.ok(lowerBig > 0n, "positive lower bound");
        assert.ok(dot > 0n && dot < lengthSquared, "perpendicular foot lies on the segment");
        const footX: bigint = ax * lengthSquared + dx * dot;
        const footY: bigint = ay * lengthSquared + dy * dot;
        assert.ok(footX > cx * lengthSquared, "foot lies beyond boxMax.x");
        assert.ok(footY < cy * lengthSquared, "foot lies below boxMin.y");
        assert.ok(
          lowerBig * lowerBig * lengthSquared <= cross * cross,
          `bound ${lower} exceeds exact clearance on the represented grid`,
        );
        // The midpoint is only an upper estimate (clearance 4*scale); a wrong 3.5*scale bound would pass it.
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
        const clearance = (p: { x: number; y: number; z: number }): number => Math.hypot(
          Math.max(boxMin.x - p.x, 0, p.x - boxMax.x),
          Math.max(boxMin.y - p.y, 0, p.y - boxMax.y),
          Math.max(boxMin.z - p.z, 0, p.z - boxMax.z),
        );
        const exactReference: number = (18 / Math.sqrt(29)) * scale;
        assert.ok(clearance(mid) > exactReference, `midpoint clearance ${clearance(mid)} vs ${exactReference}`);
      }
  });
});

test("a rounded-up subnormal square and an overflowing square cannot prune", () => {
  for (const x of [-0.75 * Math.sqrt(Number.MIN_VALUE), -Number.MAX_VALUE]) {
    const point = { x, y: 0, z: 0 };
    assert.equal(segmentBoxBound(UNIT, point, point), -Infinity);
  }
  const far = { x: -2, y: 0, z: 0 };
  const bound = segmentBoxBound(UNIT, far, far);
  assert.ok(bound > 0 && bound <= 2);
});
