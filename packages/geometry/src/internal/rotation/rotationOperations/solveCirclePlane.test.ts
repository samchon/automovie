import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { dot } from "../../vectors/vector3/dot";
import { normalize } from "../../vectors/vector3/normalize";
import { axisAngle } from "../quaternion/axisAngle";
import { rotateVector } from "../quaternion/rotateVector";
import { solveCirclePlane } from "./solveCirclePlane";

const H: IAutoMovieVector3 = normalize({ x: 0.3, y: 0.8, z: -0.2 });
const K: IAutoMovieVector3 = normalize({ x: 0.9, y: -0.1, z: 0.4 });
const P: IAutoMovieVector3 = { x: 0.2, y: 0.7, z: -0.5 };

/** The turned point's distance along the normal. */
function reach(theta: number): number {
  return dot(H, rotateVector(axisAngle(K, (theta * 180) / Math.PI), P));
}

describe("solveCirclePlane", () => {
  it("finds the turn that gave the plane, and a second one", () => {
    for (const theta of [-2.5, -0.4, 0, 1.1, 3]) {
      const found: number[] = solveCirclePlane(H, P, K, reach(theta));
      assert.equal(found.length, 2);
      assert.ok(Math.min(...found.map((t) => Math.abs(t - theta))) < 1e-9);
      for (const turn of found)
        assert.ok(Math.abs(reach(turn) - reach(theta)) < 1e-12);
    }
  });

  it("finds nothing on a plane the circle never reaches", () => {
    assert.deepEqual(solveCirclePlane(H, P, K, 2), []);
  });

  it("finds nothing for a point on the axis, which no turn moves", () => {
    const axis: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    assert.deepEqual(
      solveCirclePlane({ x: 0, y: 1, z: 0 }, axis, axis, 0),
      [],
    );
  });

  it("finds the one turn at which the circle only touches the plane", () => {
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const [turn, ...rest] = solveCirclePlane(
      up,
      { x: 0, y: 0, z: 1 },
      { x: 1, y: 0, z: 0 },
      1,
    );
    assert.equal(rest.length, 0);
    assert.ok(Math.abs(turn! + Math.PI / 2) < 1e-12);
  });

  it("finds turns accurately when radius underflows binary64 squares", () => {
    const tiny: number = powerOfTwo(-600);
    const found: number[] = solveCirclePlane(
      { x: 1, y: 0, z: 0 },
      { x: tiny, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      0,
    );
    assert.equal(found.length, 2);
    const sorted: number[] = [...found].sort((a, b) => a - b);
    assert.ok(Math.abs(sorted[0]! + Math.PI / 2) <= 1e-12);
    assert.ok(Math.abs(sorted[1]! - Math.PI / 2) <= 1e-12);

    // Subnormal radius Number.MIN_VALUE must divide directly instead of forming 1 / MIN_VALUE = Infinity.
    const subFound: number[] = solveCirclePlane(
      { x: 1, y: 0, z: 0 },
      { x: Number.MIN_VALUE, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      0,
    );
    assert.equal(subFound.length, 2);
    const subSorted: number[] = [...subFound].sort((a, b) => a - b);
    assert.ok(Math.abs(subSorted[0]! + Math.PI / 2) <= 1e-12);
    assert.ok(Math.abs(subSorted[1]! - Math.PI / 2) <= 1e-12);
  });
});
