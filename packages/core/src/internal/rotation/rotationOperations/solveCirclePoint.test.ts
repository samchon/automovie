import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { normalize } from "../../vectors/vector3/normalize";
import { axisAngle } from "../quaternion/axisAngle";
import { rotateVector } from "../quaternion/rotateVector";
import { solveCirclePoint } from "./solveCirclePoint";

describe("solveCirclePoint", () => {
  const axis: IAutoMovieVector3 = normalize({ x: 1, y: -2, z: 0.5 });
  const point: IAutoMovieVector3 = { x: 0.3, y: 0.4, z: -0.2 };

  it("finds the turn that carried a point, either way round", () => {
    for (const degrees of [-170, -90, -1, 0, 33, 120, 179])
      assert.ok(
        nclose(
          (solveCirclePoint(
            point,
            rotateVector(axisAngle(axis, degrees), point),
            axis,
          ) *
            180) /
            Math.PI,
          degrees,
          1e-9,
        ),
      );
  });

  it("turns a point as near to another as it comes", () => {
    const aim: IAutoMovieVector3 = { x: -1, y: 0.2, z: 0.7 };
    const turn: number = (solveCirclePoint(point, aim, axis) * 180) / Math.PI;
    const miss = (degrees: number): number => {
      const { x, y, z } = rotateVector(axisAngle(axis, degrees), point);
      return Math.hypot(x - aim.x, y - aim.y, z - aim.z);
    };
    for (let k: number = 1; k < 360; ++k)
      assert.ok(miss(turn) < miss(turn + k));
  });
});
