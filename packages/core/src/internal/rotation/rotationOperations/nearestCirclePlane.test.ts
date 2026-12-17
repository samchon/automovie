import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { dot } from "../../vectors/vector3/dot";
import { normalize } from "../../vectors/vector3/normalize";
import { axisAngle } from "../quaternion/axisAngle";
import { rotateVector } from "../quaternion/rotateVector";
import { nearestCirclePlane } from "./nearestCirclePlane";

const H: IAutoMovieVector3 = normalize({ x: 0.3, y: 0.8, z: -0.2 });
const K: IAutoMovieVector3 = normalize({ x: 0.9, y: -0.1, z: 0.4 });
const P: IAutoMovieVector3 = { x: 0.2, y: 0.7, z: -0.5 };

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const RIGHT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const FRONT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** How far the turned point stays from the plane. */
function miss(theta: number, d: number): number {
  const turned = rotateVector(axisAngle(K, (theta * 180) / Math.PI), P);
  return Math.abs(dot(H, turned) - d);
}

describe("nearestCirclePlane", () => {
  it("comes nearer to the plane than any other turn within the limits", () => {
    // The law of IK-Geo's subproblem_LS_tests.m, over the whole interval.
    for (const d of [-2, -0.6, 0, 0.3, 0.7, 2])
      for (const [min, max] of [
        [0, 1],
        [-1.2, 0.4],
        [0.5, 0.5],
        [1, 4],
        [-Math.PI, Math.PI],
      ] as const) {
        const turn: number = nearestCirclePlane(H, P, K, d, { min, max });
        assert.ok(turn >= min && turn <= max);
        for (let i = 0; i <= 500; ++i)
          assert.ok(
            miss(turn, d) <= miss(min + ((max - min) * i) / 500, d) + 1e-12,
            `${d} in ${min}..${max}`,
          );
      }
  });

  it("lifts an arm level with the plane, as far as it may, or straight up", () => {
    const lift = (d: number, max: number): number =>
      nearestCirclePlane(UP, RIGHT, FRONT, d, { min: 0, max });
    assert.ok(Math.abs(lift(0.5, 1) - Math.PI / 6) < 1e-12);
    assert.equal(lift(0.9, 1), 1);
    assert.ok(Math.abs(lift(3, 2) - Math.PI / 2) < 1e-12);
    // A plane below an arm that may only rise leaves it level.
    assert.equal(lift(-0.5, 1), 0);
  });

  it("leaves a point on the axis as it is", () => {
    const still = (min: number, max: number): number =>
      nearestCirclePlane(UP, FRONT, FRONT, 1, { min, max });
    assert.equal(still(-1, 2), 0);
    assert.equal(still(1, 2), 1);
  });
});
