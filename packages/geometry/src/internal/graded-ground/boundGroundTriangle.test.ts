import type { IAutoMovieHeightRule } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IBedEdge } from "./IBedEdge";
import type { IGradedGround } from "./IGradedGround";
import type { IGroundBed } from "./IGroundBed";
import { boundGroundTriangle } from "./boundGroundTriangle";
import { divideGround } from "./divideGround";
import { prepareBedVerge } from "./prepareBedVerge";
import { prepareGradedGround } from "./prepareGradedGround";

function regularPolygon(sides: number, cx: number, cz: number, radius: number): IAutoMovieHeightRule.IBedCorner[] {
  return Array.from({ length: sides }, (_, i) => {
    const angle: number = (2 * Math.PI * i) / sides;
    return { x: cx + radius * Math.cos(angle), z: cz + radius * Math.sin(angle) };
  });
}

describe("boundGroundTriangle and graded-ground queries", (): void => {
  test("skips relief sampling when a ground has no beds and requires relief when a bed influences the triangle (MX41)", (): void => {
    const baseRule: IAutoMovieHeightRule.IGraded = {
      kind: "graded",
      extent: { x: 0, z: 0, width: 20, depth: 20 },
      relief: {
        kind: "noise",
        seed: "0123456789abcdef",
        originX: 0,
        originZ: 0,
        mean: 2,
        amplitude: 2,
        wavelength: 10,
        octaves: 2,
        roughness: 0.4,
      },
      beds: [],
      tolerance: 0.1,
    };
    const noBeds: IGradedGround = prepareGradedGround(baseRule);
    let reliefCalls: number = 0;
    const tracedNoBeds: IGradedGround = {
      ...noBeds,
      relief: {
        ...noBeds.relief,
        at: (x, z) => {
          ++reliefCalls;
          return noBeds.relief.at(x, z);
        },
      },
    };
    const divided = divideGround(tracedNoBeds, 200);
    assert.ok(divided.corners.length > 0);
    assert.equal(reliefCalls, 0);

    // Control: adding an influencing bed requires relief sampling and produces the exact same bound.
    const withBed: IGradedGround = prepareGradedGround({
      ...baseRule,
      beds: [{
        polygon: [{ x: 4, z: 4 }, { x: 8, z: 4 }, { x: 8, z: 8 }, { x: 4, z: 8 }],
        height: { kind: "plane", originHeight: 2, slopeX: 0, slopeZ: 0 },
        margin: 0.5,
        cut: 0.5,
        fill: 0.5,
      }],
    });
    let bedReliefCalls: number = 0;
    const tracedWithBed: IGradedGround = {
      ...withBed,
      relief: {
        ...withBed.relief,
        at: (x, z) => {
          ++bedReliefCalls;
          return withBed.relief.at(x, z);
        },
      },
    };
    const corners = [0, 0, 20, 20, 0, 20];
    assert.equal(boundGroundTriangle(tracedWithBed, corners), boundGroundTriangle(withBed, corners));
    assert.equal(bedReliefCalls, 1);
  });

  test("hands on the beds that reach a triangle, which alone bound its parts to the same bits", (): void => {
    const square = (x: number, z: number): IAutoMovieHeightRule.IBedCorner[] =>
      [{ x: x - 1, z: z - 1 }, { x: x + 1, z: z - 1 }, { x: x + 1, z: z + 1 }, { x: x - 1, z: z + 1 }];
    const bed = (x: number, z: number) => ({
      polygon: square(x, z),
      height: { kind: "plane" as const, originHeight: 2, slopeX: 0, slopeZ: 0 },
      margin: 0.5,
      cut: 0.5,
      fill: 0.5,
    });
    const ground: IGradedGround = prepareGradedGround({
      kind: "graded",
      extent: { x: -20, z: -20, width: 40, depth: 40 },
      relief: { kind: "plane", originHeight: 1, slopeX: 0, slopeZ: 0 },
      beds: [bed(0, 0), bed(15, 15)],
      tolerance: 0.05,
    });
    const [near, far] = ground.beds as [IGroundBed, IGroundBed];
    const reached: IGroundBed[] = [];
    const whole: number = boundGroundTriangle(ground, [-3, -3, 3, 3, -3, 3], undefined, ground.beds, reached);
    assert.deepEqual(reached, [near]);

    let asked: number = 0;
    const watched: IGroundBed = {
      ...far,
      get reach() {
        ++asked;
        return far.reach;
      },
    };
    const traced: IGradedGround = { ...ground, beds: [near, watched] };
    for (const half of [[3, 3, -3, 3, 0, 0], [-3, 3, -3, -3, 0, 0]]) {
      const all: number = boundGroundTriangle(traced, half);
      asked = 0;
      assert.ok(Object.is(boundGroundTriangle(traced, half, undefined, reached), all));
      assert.equal(asked, 0);
    }
    assert.ok(whole >= 0);
  });

  test("reuses bed distance and verge slopes across boundGroundTriangle and avoids quadratic plane checks (MX42)", (): void => {
    const rule: IAutoMovieHeightRule.IGraded = {
      kind: "graded",
      extent: { x: -20, z: -20, width: 40, depth: 40 },
      relief: { kind: "plane", originHeight: 1, slopeX: 0.2, slopeZ: 0.1 },
      beds: [{
        polygon: regularPolygon(8, 0, 0, 2),
        height: { kind: "plane", originHeight: 1, slopeX: 0, slopeZ: 0 },
        margin: 0,
        cut: 0.8,
        fill: 0.3,
      }],
      tolerance: 0.05,
    };
    const ground: IGradedGround = prepareGradedGround(rule);
    const baseBed: IGroundBed = ground.beds[0]!;
    let distanceCalls: number = 0;
    let cutCalls: number = 0;
    let fillCalls: number = 0;
    const countedBed: IGroundBed = {
      ...baseBed,
      distance: (x, z) => { ++distanceCalls; return baseBed.distance(x, z); },
      cut: { ...baseBed.cut, at: (x, z, outer) => { ++cutCalls; return baseBed.cut.at(x, z, outer); } },
      fill: { ...baseBed.fill, at: (x, z, outer) => { ++fillCalls; return baseBed.fill.at(x, z, outer); } },
    };
    // Triangle near the bed cone where both cut and fill verges are active and non-planar.
    const corners = [2.5, -1, 5.5, 4, 2.5, 4];
    const expected: number = boundGroundTriangle(ground, corners);
    const actual: number = boundGroundTriangle({ ...ground, beds: [countedBed] }, corners);
    assert.equal(actual, expected);
    assert.equal(distanceCalls, 1);
    assert.equal(cutCalls, 1);
    assert.equal(fillCalls, 1);

    // Control: verge.plane on a 12-sided polygon with margin 0 does O(E) edge offset reads, not O(E^2).
    const poly12 = regularPolygon(12, 0, 0, 2);
    const bed12 = prepareGradedGround({ ...rule, beds: [{ ...rule.beds[0]!, polygon: poly12, margin: 0 }] }).beds[0]!;
    let nxReads: number = 0;
    const tracedEdges: readonly IBedEdge[] = bed12.edges.map((e) => ({
      ...e,
      get nx() { ++nxReads; return e.nx; },
    }));
    const verge = prepareBedVerge({ margin: 0, plane: bed12.plane }, tracedEdges, 0.8, 1);
    nxReads = 0;
    // Boundary corner (2, 0) plus two exterior points along edge 0's strip.
    const planeCorners = [2, 0, 3, 0.5, 2.5, 0.2];
    const p1 = verge.plane(planeCorners);
    const pRef = bed12.cut.plane(planeCorners);
    assert.deepEqual(p1, pRef);
    // 3 corners * 12 edges = 36 linear offsets (with margin=0 quadratic check did up to 12*3*12 = 432).
    assert.ok(nxReads <= 48, `expected <= 48 nx reads for 12-sided verge.plane, got ${nxReads}`);

    // Control: ground.at preserves exact boundary-corner membership and asymmetric cut/fill rates.
    const onCorner = ground.at(2, 0);
    assert.equal(onCorner.value, 1);
    assert.equal(onCorner.x, 0);
    assert.equal(onCorner.z, 0);
    const outsideCut = ground.at(10, 0);
    // Relief at (10, 0) = 1 + 0.2*10 = 3; cut from corner (2,0) at height 1 with rate 0.8 = 1 + 0.8*8 = 7.4 -> relief wins.
    assert.equal(outsideCut.value, 3);
    const steepRelief = prepareGradedGround({ ...rule, relief: { kind: "plane", originHeight: 10, slopeX: 0, slopeZ: 0 } });
    assert.ok(Math.abs(steepRelief.at(5, 0).value - (1 + 0.8 * 3)) < 1e-12);
    const lowRelief = prepareGradedGround({ ...rule, relief: { kind: "plane", originHeight: -10, slopeX: 0, slopeZ: 0 } });
    assert.ok(Math.abs(lowRelief.at(5, 0).value - (1 - 0.3 * 3)) < 1e-12);
  });
});
