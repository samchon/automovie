import { AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { convertBvhScale } from "./convertBvhScale";

/** World directions of the file's axes after a turn about X. */
function axes(degrees: number): [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] {
  const turn = Quaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(degrees);
  return [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map(
    (axis: IAutoMovieVector3): IAutoMovieVector3 => Quaternion.rotateVector(turn, axis),
  ) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
}

test("convertBvhScale exchanges the axes of a Z-up file and refuses a skewed scale", (): void => {
  const { x, y, z }: IAutoMovieVector3 = convertBvhScale({ x: 2, y: 3, z: 4 }, axes(-90));
  for (const [actual, wanted] of [[x, 2], [y, 4], [z, 3]] as const) assert.ok(Math.abs(actual - wanted) < 1e-12);
  const even: IAutoMovieVector3 = convertBvhScale({ x: 2, y: 2, z: 2 }, axes(30));
  for (const value of [even.x, even.y, even.z]) assert.ok(Math.abs(value - 2) < 1e-12);
  assert.throws((): unknown => convertBvhScale({ x: 1, y: 2, z: 1 }, axes(30)), /does not follow the world axes/u);
});
