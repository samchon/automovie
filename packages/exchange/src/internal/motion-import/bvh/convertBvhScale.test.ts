import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBvhScale } from "./IBvhScale";
import { convertBvhScale } from "./convertBvhScale";

/** World directions of the file's axes after a turn about X. */
function axes(degrees: number): [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] {
  const turn = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(degrees);
  return [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map(
    (axis: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(turn, axis),
  ) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
}

test("convertBvhScale exchanges the axes of a Z-up file and tells a skewed scale", (): void => {
  const cases: readonly [IAutoMovieVector3, number, [number, number, number], boolean][] = [
    [{ x: 2, y: 3, z: 4 }, -90, [2, 4, 3], true],
    [{ x: 2, y: 2, z: 2 }, 30, [2, 2, 2], true],
    // The file's Y axis stands 30 degrees off the world's: 2 cos^2 + sin^2 along Y, 2 sin^2 + cos^2 along Z.
    [{ x: 1, y: 2, z: 1 }, 30, [1, 1.75, 1.25], false],
  ];
  for (const [factors, degrees, wanted, kept] of cases) {
    const { scale, exact }: IBvhScale = convertBvhScale(factors, axes(degrees));
    for (const [place, value] of [scale.x, scale.y, scale.z].entries()) assert.ok(Math.abs(value - wanted[place]!) < 1e-12);
    assert.equal(exact, kept);
  }
});
