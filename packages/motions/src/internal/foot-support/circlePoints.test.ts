import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { circlePoints } from "./circlePoints";

describe("circlePoints", (): void => {
  const middle: IAutoMovieVector3 = { x: 1, y: 0.25, z: -2 };
  const points: IAutoMovieVector3[] = circlePoints(middle, 0.5);

  test("reads sixteen points on the level circle at the radius", (): void => {
    assert.equal(points.length, 16);
    for (const p of points) {
      assert.equal(p.y, 0.25);
      assert.ok(Math.abs(Math.hypot(p.x - 1, p.z + 2) - 0.5) < 1e-12);
    }
  });

  test("starts on +x and turns a sixteenth of a circle per point toward +z", (): void => {
    assert.deepEqual(points[0], { x: 1.5, y: 0.25, z: -2 });
    assert.ok(Math.abs(points[4]!.x - 1) < 1e-12);
    assert.ok(Math.abs(points[4]!.z + 1.5) < 1e-12);
    assert.ok(Math.abs(points[8]!.x - 0.5) < 1e-12);
  });

  test("centres the points on the middle", (): void => {
    const sum: IAutoMovieVector3 = points.reduce(
      (a: IAutoMovieVector3, p: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: a.x + p.x,
        y: a.y + p.y,
        z: a.z + p.z,
      }),
      { x: 0, y: 0, z: 0 },
    );
    assert.ok(Math.abs(sum.x / 16 - 1) < 1e-12);
    assert.ok(Math.abs(sum.z / 16 + 2) < 1e-12);
  });
});
