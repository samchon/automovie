import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IModelLimb } from "./IModelLimb";
import { stationModelLimb } from "./stationModelLimb";

/** A window frame whose left post is 0.2 wide and its sill 0.1 high. */
const FRAME: IAutoMovieModelShapeExtrusion = {
  type: "extrusion",
  outer: [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 2 },
    { x: 0, y: 2 },
  ],
  holes: [
    [
      { x: 0.2, y: 0.1 },
      { x: 0.9, y: 0.1 },
      { x: 0.9, y: 1.9 },
      { x: 0.2, y: 1.9 },
    ],
  ],
  depth: 0.15,
};

function axes({ frame }: IModelLimb): Record<"along" | "out", IAutoMovieVector3> {
  return {
    along: rotateVector(frame.rotation, { x: 1, y: 0, z: 0 }),
    out: rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }),
  };
}

describe("stationModelLimb", () => {
  it("stands in the middle of a window's post and of its sill", () => {
    const post = stationModelLimb(FRAME, { hole: 0, side: "x-min", face: "z-min" });
    assert.ok(vclose(post.frame.position, { x: 0.1, y: 1, z: 0 }, 1e-12));
    assert.ok(nclose(post.length, 1.8, 1e-12));
    // A round post of that diameter is as long round as this one, 0.7.
    assert.ok(nclose(post.aperture * Math.PI, 0.7, 1e-12));
    assert.ok(vclose(axes(post).along, { x: 0, y: 1, z: 0 }, 1e-12));
    assert.ok(vclose(axes(post).out, { x: 0, y: 0, z: -1 }, 1e-12));
    const sill = stationModelLimb(FRAME, { hole: 0, side: "y-min", face: "z-max" });
    assert.ok(vclose(sill.frame.position, { x: 0.55, y: 0.05, z: 0 }, 1e-12));
    assert.ok(nclose(sill.length, 0.7, 1e-12));
    assert.ok(vclose(axes(sill).along, { x: 1, y: 0, z: 0 }, 1e-12));
    assert.ok(vclose(axes(sill).out, { x: 0, y: 0, z: 1 }, 1e-12));
  });

  it("finds the same post whichever way the rings run", () => {
    const turned: IAutoMovieModelShapeExtrusion = {
      ...FRAME,
      outer: [...FRAME.outer].reverse(),
      holes: FRAME.holes!.map((hole) => [...hole].reverse()),
    };
    for (const side of ["x-min", "x-max", "y-min", "y-max"] as const) {
      const request = { hole: 0, side, face: "z-min" } as const;
      const there = stationModelLimb(FRAME, request);
      const back = stationModelLimb(turned, request);
      assert.ok(vclose(there.frame.position, back.frame.position, 1e-12));
      assert.ok(nclose(there.length, back.length, 1e-12));
    }
  });

  it("follows a leaning arm of even width down the middle", () => {
    // A slanted arm 0.1 across, whose outer edge is cut off at both ends.
    const slope: number = 0.5;
    const square: number = 0.1 * Math.hypot(1, slope);
    const arm = stationModelLimb(
      {
        type: "extrusion",
        outer: [
          { x: -0.2 * slope - square, y: -0.2 },
          { x: 3, y: -0.2 },
          { x: 3, y: 1.2 },
          { x: 1.2 * slope - square, y: 1.2 },
        ],
        holes: [
          [
            { x: 0, y: 0 },
            { x: 2, y: 0 },
            { x: 2, y: 1 },
            { x: slope, y: 1 },
          ],
        ],
        depth: 0.1,
      },
      { hole: 0, side: "x-min", face: "z-min" },
    );
    assert.ok(nclose(arm.length, Math.hypot(1, slope), 1e-12));
    // Square across itself, 0.1 by 0.1, however much it leans.
    assert.ok(nclose(arm.aperture * Math.PI, 0.4, 1e-12));
    const { x, y } = arm.frame.position;
    assert.ok(nclose(y, 0.5, 1e-12));
    assert.ok(nclose(x, 0.25 - square / 2, 1e-12));
    const { along } = axes(arm);
    assert.ok(nclose(along.x / along.y, slope, 1e-12));
  });

  it("refuses a hole it has not and a solid board", () => {
    const request = { side: "x-min", face: "z-min" } as const;
    assert.throws(() => stationModelLimb(FRAME, { hole: 1, ...request }), /1 holes/);
    assert.throws(
      () =>
        stationModelLimb({ ...FRAME, holes: undefined }, { hole: 0, ...request }),
      /0 holes/,
    );
  });
});
