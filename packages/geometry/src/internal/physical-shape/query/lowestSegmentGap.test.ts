import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { bracketedMinimum } from "../../numeric-search/bracketedSearch/bracketedMinimum";
import type { ISegmentGap } from "./ISegmentGap";
import { lowestSegmentGap } from "./lowestSegmentGap";
import { preparePhysicalShapeNearestQuery } from "./preparePhysicalShapeNearestQuery";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const STILL: IAutoMovieRigidTransform = { position: at(0, 0, 0), rotation: { x: 0, y: 0, z: 0, w: 1 } };
const base = { id: "solid", material: "wood", transform: STILL };
const SHAPES: readonly IAutoMoviePhysicalShape[] = [
  { ...base, kind: "sphere", radius: 0.4 },
  { ...base, kind: "capsule", radius: 0.2, halfLength: 0.6 },
  { ...base, kind: "box", halfExtents: at(0.5, 0.3, 0.7) },
  { ...base, kind: "hull", points: Array.from({ length: 24 }, (_, one) => at(0.6 * Math.sin(2.4 * one), 0.5 - one / 23, 0.5 * Math.cos(2.4 * one))) },
];
/** Segments beside, over and through the shapes, with the radius at both ends. */
const SEGMENTS: readonly (readonly [from: IAutoMovieVector3, to: IAutoMovieVector3, taper: readonly [number, number]])[] =
  Array.from({ length: 60 }, (_, one) => [
    at(1.5 * Math.sin(one + 1), 1.2 * Math.cos(1.7 * one), 1.4 * Math.sin(2.3 * one)),
    at(1.5 * Math.cos(3.1 * one), 1.2 * Math.sin(0.9 * one + 2), 1.4 * Math.cos(1.3 * one)),
    [0.05 + 0.04 * Math.sin(one), 0.05 + 0.04 * Math.cos(2 * one)],
  ]);

describe("The least gap of a widened segment", () => {
  test("it is as small as that of a fine search, from a third of its readings", () => {
    for (const shape of SHAPES) {
      let [most, all, searched]: [number, number, number] = [0, 0, 0];
      const radius: number = shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;
      const point = preparePhysicalShapeNearestQuery(shape)(STILL);
      for (const [from, to, taper] of SEGMENTS) {
        const way: IAutoMovieVector3 = at(to.x - from.x, to.y - from.y, to.z - from.z);
        const rise: number = taper[1] - taper[0];
        let count: number = 0;
        const read = (share: number): ISegmentGap => {
          ++count;
          const place: IAutoMovieVector3 = at(from.x + share * way.x, from.y + share * way.y, from.z + share * way.z);
          const { distance, normal } = point(place, place);
          return {
            gap: distance - taper[0] - rise * share,
            slope: normal.x * way.x + normal.y * way.y + normal.z * way.z - rise,
            reach: distance + radius,
          };
        };
        const found: number = lowestSegmentGap(read, rise, 4);
        all += count;
        most = Math.max(most, count);
        const gap: number = read(found).gap;
        count = 0;
        const { value } = bracketedMinimum((share) => read(share).gap, 0, 1, 1e-9);
        searched += count + 2;
        assert.ok(gap <= Math.min(value, read(0).gap, read(1).gap) + 1e-12, `${shape.kind}: ${gap} instead of ${value}`);
        // The whole query stops at the same gap.
        assert.ok(Math.abs(preparePhysicalShapeNearestQuery(shape, taper)(STILL)(from, to).distance - gap) < 1e-12, shape.kind);
      }
      assert.ok(all * 3 <= searched,`${shape.kind}: ${all} readings, where the search took ${searched}`);
      assert.ok(most <= 16, `${shape.kind}: ${most}`);
    }
  });

  test("over one feature the two ends give it at once", () => {
    // 0.3 beside a point, with a radius that falls by 0.1 over a metre.
    let count: number = 0;
    const read = (share: number): ISegmentGap => {
      ++count;
      const reach: number = Math.sqrt((share - 0.5) ** 2 + 0.09);
      return { gap: reach - 0.1 + 0.1 * share, slope: (share - 0.5) / reach + 0.1, reach };
    };
    const found: number = lowestSegmentGap(read, -0.1, 1);
    assert.ok(Math.abs(found - (0.5 - 0.03 / Math.sqrt(0.99))) < 1e-15);
    assert.equal(count, 3);
  });

  test("a kink between two straight stretches is met at once, and a tie goes to the first end", () => {
    let count: number = 0;
    const kink = (share: number): ISegmentGap => {
      ++count;
      const falls: boolean = share < 0.3;
      return { gap: falls ? -share : 2 * share - 0.9, slope: falls ? -1 : 2, reach: -1 };
    };
    assert.ok(Math.abs(lowestSegmentGap(kink, 0, 1) - 0.3) < 1e-15);
    assert.ok(count <= 3, `${count}`);
    assert.equal(lowestSegmentGap(() => ({ gap: 1, slope: 0, reach: 1 }), 0, 1), 0);
    assert.equal(lowestSegmentGap((share) => ({ gap: 1 - share, slope: -1, reach: 1 - share }), 0, 1), 1);
  });
});
