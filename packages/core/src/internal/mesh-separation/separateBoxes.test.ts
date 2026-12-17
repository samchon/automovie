import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { axisAngle } from "../rotation/quaternion/axisAngle";
import { identity } from "../rotation/quaternion/identity";
import type { IOrientedBox } from "./IOrientedBox";
import { orientBox } from "./orientBox";
import { separateBoxes } from "./separateBoxes";

describe("separateBoxes", (): void => {
  it("measures the gap or the overlap along the axis that parts them most", (): void => {
    const apart = separateBoxes(cube(at(0, 0, 0)), cube(at(3, 1, 0)));
    assert.ok(nclose(apart.gap, 1));
    assert.ok(nclose(Math.abs(apart.axis.x), 1));
    assert.ok(nclose(separateBoxes(cube(at(0, 0, 0)), cube(at(1.5, 1, 0))).gap, -0.5));
  });

  it("sees a corner by the turned box's own face", (): void => {
    // Both reach 1 and sqrt(2) along X; the diagonal neighbour is parted by the
    // face of the one that is turned by 45 degrees.
    const turned: IOrientedBox = cube(at(2, 0, 2), axisAngle(Y, 45));
    const { gap, axis } = separateBoxes(cube(at(0, 0, 0)), turned);
    assert.ok(nclose(gap, 2 * Math.SQRT2 - 1 - Math.SQRT2));
    assert.ok(nclose(Math.abs(axis.x), Math.SQRT1_2));
  });

  it("finds two crossed edges that no face parts", (): void => {
    // Long bars on edge, one along X and one along Z, cross above each other.
    const bar = (position: IAutoMovieVector3, rotation: IAutoMovieQuaternion, along: "x" | "z") =>
      orientBox(
        {
          min: { x: along === "x" ? -5 : -1, y: -1, z: along === "z" ? -5 : -1 },
          max: { x: along === "x" ? 5 : 1, y: 1, z: along === "z" ? 5 : 1 },
        },
        position,
        rotation,
      );
    const { gap, axis } = separateBoxes(
      bar(at(0, 0, 0), axisAngle({ x: 1, y: 0, z: 0 }, 45), "x"),
      bar(at(0, 3, 0), axisAngle({ x: 0, y: 0, z: 1 }, 45), "z"),
    );
    assert.ok(nclose(gap, 3 - 2 * Math.SQRT2));
    assert.ok(vclose({ x: axis.x, y: Math.abs(axis.y), z: axis.z }, Y));
  });
});

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

function at(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

/** A cube 2 m wide. */
function cube(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = identity(),
): IOrientedBox {
  return orientBox({ min: at(-1, -1, -1), max: at(1, 1, 1) }, position, rotation);
}
