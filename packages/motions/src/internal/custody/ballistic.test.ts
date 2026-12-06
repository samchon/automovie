import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ballistic } from "./ballistic";

describe("ballistic", () => {
  test("releases on the parabola that reaches the target after t", () => {
    const point: IAutoMovieVector3 = { x: 0.2, y: 1.1, z: -0.4 };
    const target: IAutoMovieVector3 = { x: 1.4, y: 0.9, z: 0.6 };
    const t: number = 0.6;
    const v: IAutoMovieVector3 = ballistic(point, target, t);
    const g: number = AutoMovieEngineGravity.STANDARD;
    assert.ok(Math.abs(point.x + v.x * t - target.x) < 1e-12);
    assert.ok(Math.abs(point.y + v.y * t - 0.5 * g * t * t - target.y) < 1e-12);
    assert.ok(Math.abs(point.z + v.z * t - target.z) < 1e-12);
  });
});
