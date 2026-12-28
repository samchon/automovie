import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePlanarRegion, IAutoMovieVector2 } from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { partPlanarRegion } from "./partPlanarRegion";
import { triangulatePlanarParts } from "./triangulatePlanarParts";

const p = (x: number, y: number): IAutoMovieVector2 => ({ x, y });
const box = (low: number, high: number): IAutoMovieVector2[] => [p(low, low), p(high, low), p(high, high), p(low, high)];
const areas = (parts: readonly IAutoMoviePlanarRegion[]): number[] =>
  parts.map(({ outer, holes }) => [outer, ...(holes ?? [])].reduce(
    (sum, ring, i) => sum + (i ? -1 : 1) * Math.abs(measurePlanarArea(ring)), 0)).sort((a, b) => a - b);

describe("partPlanarRegion", () => {
  test("gives a region without a fault back as it is", () => {
    const region = { outer: box(0, 4), holes: [box(1, 2)] };
    const parted = partPlanarRegion(region, "plate");
    assert.ok(parted.success);
    assert.deepEqual(parted.value, [region]);
  });

  test("parts a ring that crosses itself, also where its loops cancel out, and names the crossing once", () => {
    // The first has two loops of one square metre each, the second one of 0.8 and one of 1.8.
    for (const [outer, expected] of [
      [[p(0, 0), p(2, 2), p(2, 0), p(0, 2)], [1, 1]],
      [[p(0, 0), p(2, 2), p(2, 0), p(0, 3)], [0.8, 1.8]],
    ] as const)
      for (const ring of [outer, [...outer].reverse()]) {
        const parted = partPlanarRegion({ outer: ring }, "plate");
        assert.ok(!parted.success);
        assert.equal(parted.errors.length, 1);
        assert.match(parted.errors[0]!.reason, /^plate outer ring crosses itself between edge 0 and edge 2/u);
        areas(parted.value).forEach((area, i) => assert.ok(Math.abs(area - expected[i]!) < 1e-12));
        assert.equal(parted.value.length, 2);
      }
  });

  test("leaves out what a ring goes around twice, and takes a hole only from the outer ring", () => {
    // It encloses 23 square metres and goes twice around the square from (1, 1) to (3, 3).
    const twice = partPlanarRegion({ outer: [p(0, 0), p(5, 0), p(5, 5), p(1, 5), p(1, 1), p(3, 1), p(3, 3), p(0, 3)] }, "plate");
    assert.ok(!twice.success);
    assert.ok(Math.abs(areas(twice.value).reduce((sum, area) => sum + area, 0) - 19) < 1e-12);
    // A hole that reaches out of the plate takes its share, and one beside it takes and adds nothing.
    const across = partPlanarRegion({ outer: box(0, 4), holes: [box(3, 5), box(6, 7)] }, "plate");
    assert.ok(!across.success);
    assert.deepEqual(areas(across.value), [15]);
  });

  test("has no part where nothing is enclosed", () => {
    for (const outer of [[], [p(0, 0), p(1, 1)], [p(0, 0), p(1, 0), p(3, 0)]]) {
      const parted = partPlanarRegion({ outer }, "plate");
      assert.ok(!parted.success);
      assert.deepEqual(parted.value, []);
      assert.equal(parted.errors.length, 1);
    }
  });

  test("triangulates each part", () => {
    const cut = triangulatePlanarParts([p(0, 0), p(2, 2), p(2, 0), p(0, 3)], [], "plate");
    assert.ok(!cut.success);
    assert.equal(cut.value.length, 2);
    assert.ok(Math.abs(cut.value.reduce((sum, { area }) => sum + area, 0) - 2.6) < 1e-12);
  });

  test("does not re-admit a faulty region across triangulatePlanarParts, partPlanarRegion, and combinePlanarRegions", () => {
    let outerReads: number = 0;
    const raw: readonly IAutoMovieVector2[] = [p(0, 0), p(2, 2), p(2, 0), p(0, 3)];
    const tracked: IAutoMovieVector2[] = raw.map((pt, idx) =>
      idx === 0
        ? {
            get x(): number {
              ++outerReads;
              return pt.x;
            },
            y: pt.y,
          }
        : pt,
    );
    const cut = triangulatePlanarParts(tracked, [], "plate");
    assert.ok(!cut.success);
    assert.equal(cut.value.length, 2);
    assert.equal(cut.errors.length, 1);
    assert.match(cut.errors[0]!.reason, /^plate outer ring crosses itself between edge 0 and edge 2/u);
    // Single admission + crossing reason + one union pass reads outer[0].x strictly fewer times than 3 full admissions.
    assert.ok(outerReads <= 30, `expected <= 30 outer[0].x reads (no triple admission), got ${outerReads}`);
  });
});
