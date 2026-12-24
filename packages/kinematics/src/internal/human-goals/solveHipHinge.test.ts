import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { solveHipHinge } from "./solveHipHinge";

/** Metres and cosines, over the roundoff of a few dozen rotations on metre-scale figures. */
const PRECISION = 1e-9;
const PIVOT: Vector = { x: 0, y: 0.9, z: 0 };
/** Two straight legs, 0.8 m long. */
const LEGS = [0.1, -0.1].map((x) => ({ hip: { x, y: 0.9, z: 0 }, ankle: { x, y: 0.1, z: 0 }, length: 0.8 }));
const SHOULDER: Vector = { x: 0, y: 1.4, z: 0 };

/** Where the hinge takes a point of the trunk. */
function taken({ rotation, shift }: solveHipHinge.ISolution, point: Vector): Vector {
  return V.add(V.add(PIVOT, shift), Q.rotateVector(rotation, V.subtract(point, PIVOT)));
}

describe("solveHipHinge", () => {
  it("turns an arm's root by the least angle that brings it near enough", () => {
    const to: Vector = { x: 0, y: 1.4, z: 1 };
    const solution = solveHipHinge({ pivot: PIVOT, trunk: null, legs: LEGS, demands: [{ from: SHOULDER, to, within: 0.8 }] });
    assert.ok(nclose(V.distance(taken(solution, SHOULDER), to), 0.8, PRECISION));
    // The hips are on the axis of a straight lean, so the legs keep their length.
    assert.ok(vclose(solution.shift, { x: 0, y: 0, z: 0 }, PRECISION));
    // The root is 0.5 m over the hips. At an angle a it is 0.8 m from the place where 0.25 cos a + 0.5 sin a = 0.43.
    const angle: number = Math.atan2(0.5, 0.25) - Math.acos(0.43 / Math.hypot(0.25, 0.5));
    assert.ok(vclose(taken(solution, SHOULDER), { x: 0, y: 0.9 + 0.5 * Math.cos(angle), z: 0.5 * Math.sin(angle) }, PRECISION));
  });

  it("sinks at the hips until a point lies on its place, and never rises to it", () => {
    const low: Vector = { x: 0.1, y: 1.3, z: 0.25 };
    const solution = solveHipHinge({ pivot: PIVOT, trunk: null, legs: LEGS, demands: [{ from: SHOULDER, to: low, within: 0 }] });
    assert.ok(vclose(taken(solution, SHOULDER), low, PRECISION));
    assert.ok(nclose(solution.shift.y, 1.3 - 0.9 - Math.sqrt(0.25 - 0.01 - 0.0625), PRECISION));
    for (const { hip, ankle, length } of LEGS) assert.ok(V.distance(taken(solution, hip), ankle) <= length + PRECISION);
    const high: Vector = { x: 0, y: 1.6, z: 0.1 };
    // A place ahead and a little above the arc draws the hips along.
    const ahead: Vector = { x: 0, y: 1.36, z: 0.22 };
    const along = solveHipHinge({ pivot: PIVOT, trunk: null, legs: LEGS, demands: [{ from: SHOULDER, to: ahead, within: 0 }] });
    assert.ok(vclose(taken(along, SHOULDER), ahead, 1e-6));
    assert.ok(along.shift.z > 0);
    const missed = solveHipHinge({ pivot: PIVOT, trunk: null, legs: LEGS, demands: [{ from: SHOULDER, to: high, within: 0 }] });
    assert.ok(missed.shift.y <= PRECISION);
    assert.ok(V.distance(taken(missed, SHOULDER), high) > 0.1);
  });

  it("keeps the mass over the feet by moving the pelvis against the trunk", () => {
    const trunk = { centre: { x: 0, y: 1.2, z: 0 }, share: 0.6, room: 0.01 };
    const from: Vector = { x: -0.2, y: 1.4, z: 0 };
    const to: Vector = { x: -0.2, y: 1.4, z: 0.65 };
    const solution = solveHipHinge({ pivot: PIVOT, trunk, legs: LEGS, demands: [{ from, to, within: 0.57 }] });
    assert.ok(nclose(V.distance(taken(solution, from), to), 0.57, 1e-6));
    // Six tenths of the mass go with the trunk's centre and four tenths half as far as the hips.
    const way: Vector = V.add(V.scale(V.subtract(taken(solution, trunk.centre), trunk.centre), 0.6), V.scale(solution.shift, 0.2));
    assert.ok(nclose(V.length(V.horizontal(way)), 0.01, 1e-6));
    assert.ok(solution.shift.z < 0);
    // Within its room the mass follows the trunk.
    const free = solveHipHinge({ pivot: PIVOT, trunk: { ...trunk, room: 0.1 }, legs: LEGS, demands: [{ from, to, within: 0.57 }] });
    assert.ok(nclose(free.shift.z, 0, PRECISION));
    for (const { hip, ankle, length } of LEGS) assert.ok(V.distance(taken(solution, hip), ankle) <= length + 1e-6);
  });

  it("meets two arms at once and points at a place that it does not reach", () => {
    const demands = [-0.2, 0.2].map((x) => ({ from: { x, y: 1.4, z: 0 }, to: { x, y: 1.4, z: 0.7 }, within: 0.57 }));
    const both = solveHipHinge({ pivot: PIVOT, trunk: null, legs: LEGS, demands });
    for (const { from, to } of demands) assert.ok(V.distance(taken(both, from), to) <= 0.57 + 1e-6);
    const away: Vector = { x: 0, y: 1.4, z: 9 };
    const far = solveHipHinge({ pivot: PIVOT, trunk: null, legs: LEGS, demands: [{ from: SHOULDER, to: away, within: 0.8 }] });
    const [arm, way] = [taken(far, SHOULDER), away].map((point) => V.normalize(V.subtract(point, PIVOT)));
    assert.ok(nclose(V.dot(arm!, way!), 1, PRECISION));
  });
});
