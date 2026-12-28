import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { segmentPiercesTriangle } from "./segmentPiercesTriangle";

// The unit right triangle on the z = 0 plane.
const FLOOR: number[][] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
];

describe("segmentPiercesTriangle", () => {
  test("passes a segment through the interior and hands the witness to the classifier", () => {
    const seen: number[][] = [];
    assert.equal(
      segmentPiercesTriangle([0.25, 0.25, -1], [0.25, 0.25, 1], FLOOR, 0, (point) => {
        seen.push([...point]);
        return true;
      }),
      true,
    );
    assert.deepEqual(seen, [[0.25, 0.25, 0]]);
    assert.equal(
      segmentPiercesTriangle([0.25, 0.25, -1], [0.25, 0.25, 1], FLOOR, 0, () => false),
      false,
    );
  });

  test("refuses a segment ending on the surface, missing it or lying parallel", () => {
    assert.equal(segmentPiercesTriangle([0.25, 0.25, -1], [0.25, 0.25, 0], FLOOR, 0), false);
    assert.equal(segmentPiercesTriangle([2, 2, -1], [2, 2, 1], FLOOR, 0), false);
    assert.equal(segmentPiercesTriangle([0, 0, 1], [1, 1, 1], FLOOR, 0), false);
  });

  test("answers alike at any size and on both sides of a hair's breadth", () => {
    for (const size of [powerOfTwo(-40), 1, powerOfTwo(40)]) {
      const scaled = (point: number[]): number[] => point.map((value) => value * size);
      const floor: number[][] = FLOOR.map(scaled);
      const through = (x: number): boolean =>
        segmentPiercesTriangle(scaled([x, 0.25, -1]), scaled([x, 0.25, 1]), floor, 0);
      assert.equal(through(powerOfTwo(-60)), true, `${size} inside`);
      assert.equal(through(0), false, `${size} on the edge`);
      assert.equal(through(-powerOfTwo(-60)), false, `${size} outside`);
      const down = (z: number): boolean =>
        segmentPiercesTriangle(scaled([0.25, 0.25, 1]), scaled([0.25, 0.25, z]), floor, 0);
      assert.equal(down(-powerOfTwo(-60)), true, `${size} through`);
      assert.equal(down(powerOfTwo(-60)), false, `${size} above`);
    }
  });

  test("narrows every bound inward by the tolerance", () => {
    // u = 0.05 lies inside, but within a 0.1 margin of the edge.
    assert.equal(segmentPiercesTriangle([0.05, 0.3, -1], [0.05, 0.3, 1], FLOOR, 0), true);
    assert.equal(segmentPiercesTriangle([0.05, 0.3, -1], [0.05, 0.3, 1], FLOOR, 0.1), false);
  });

  test("keeps both endpoint shares above a small margin in either direction", (): void => {
    const accepted: boolean[] = [];
    // The shorter share is 1 / (2^56 + 1). Its complement rounds to one.
    const small: number = powerOfTwo(-56);
    for (const scale of [1, powerOfTwo(-400), powerOfTwo(350)]) {
      const floor = FLOOR.map((row) => row.map((v) => v * scale));
      const a: number[] = [scale / 4, scale / 4, scale];
      const b: number[] = [scale / 4, scale / 4, -small * scale];
      for (const [p, q] of [[a, b], [b, a]] as const) {
        accepted.push(segmentPiercesTriangle(p, q, floor, small / 2));
        accepted.push(segmentPiercesTriangle(p, q, floor, small));
      }
    }
    assert.deepEqual(accepted, Array.from({ length: 6 }, () => [true, false]).flat());
  });

  test("reports a point on the plane even when subtracting the endpoints would overflow", (): void => {
    const hits: number[][] = [];
    for (const z of [Number.MAX_VALUE, -Number.MAX_VALUE]) {
      const crosses = segmentPiercesTriangle(
        [0.25, 0.25, z], [0.25, 0.25, -z], FLOOR, 0,
        (point) => {
          hits.push([...point]);
          return true;
        },
      );
      assert.equal(crosses, true);
    }
    assert.equal(hits.length, 2);
    for (const [x, y, z] of hits)
      assert.ok(x === 0.25 && y === 0.25 && z === 0, String([x, y, z]));
  });

  test("preserves exact common-scale volume ratios and contact interpolation at extreme exponents", () => {
    for (const s of [powerOfTwo(-400), powerOfTwo(350)]) {
      const scaled = (point: readonly number[]): number[] => point.map((v) => v * s);
      const tri: number[][] = FLOOR.map(scaled);
      const hits: number[][] = [];
      // Segment from z = -1*s to z = +3*s crosses z = 0 at exact share = 0.25.
      assert.equal(
        segmentPiercesTriangle(
          scaled([0.25, 0.25, -1]),
          scaled([0.25, 0.25, 3]),
          tri,
          0.1,
          (pt) => {
            hits.push([...pt]);
            return true;
          },
        ),
        true,
      );
      assert.equal(hits.length, 1);
      assert.ok(Math.abs(hits[0]![0]! - 0.25 * s) <= 1e-12 * s);
      assert.ok(Math.abs(hits[0]![1]! - 0.25 * s) <= 1e-12 * s);
      assert.ok(Math.abs(hits[0]![2]!) <= 1e-12 * s);
      // Barycentric tolerance narrows consistently at extreme scale (0.05 < 0.1 rejected).
      assert.equal(
        segmentPiercesTriangle(scaled([0.05, 0.3, -1]), scaled([0.05, 0.3, 1]), tri, 0.1),
        false,
      );
    }
  });

  test("rejects on-plane endpoints before running the three edge orient3dFilter checks", () => {
    // origin lies on the z = 0 triangle plane, so originSide is 0 (unsettled);
    // old code ran all 3 orient3dFilter checks reading target before certifying from === 0.
    let targetReads: number = 0;
    const trackedTarget: readonly number[] = new Proxy([0.25, 0.25, 1], {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++targetReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    assert.equal(
      segmentPiercesTriangle([0.25, 0.25, 0], trackedTarget, FLOOR, 0, undefined, 0, 1),
      false,
    );
    assert.equal(
      targetReads,
      0,
      `expected 0 target coordinate reads when origin lies on plane, got ${targetReads}`,
    );
  });
});
