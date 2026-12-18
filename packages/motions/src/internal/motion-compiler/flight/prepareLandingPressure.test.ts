import { AutoMovieCoreGravity } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILandingDescentCourse } from "./ILandingDescentCourse";
import { prepareLandingDescent } from "./prepareLandingDescent";
import type { ILandingPressure } from "./ILandingPressure";
import type { ILandingPressureCourse } from "./ILandingPressureCourse";
import { prepareLandingPressure } from "./prepareLandingPressure";

const REST: number = 1;

describe("prepareLandingPressure", () => {
  test("the ground pushes through the mass centre from one held point", () => {
    const landing: ILandingPressure = arrive({ x: 0.3, y: -2, z: 0.8 });
    const { point, way }: ILandingPressureCourse = prepareLandingPressure(landing);
    const h: number = 1e-3;
    const at = (t: number): IAutoMovieVector3 => ({
      x: landing.centre.x + way(t).x,
      y:
        REST +
        landing.descent.settle(t).held * (landing.centre.y - REST) +
        landing.descent.settle(t).carried * landing.velocity.y,
      z: landing.centre.z + way(t).z,
    });
    for (const t of [0.1, 0.3, 0.7]) {
      const [a, b, c]: IAutoMovieVector3[] = [at(t - h), at(t), at(t + h)];
      const force = (axis: "x" | "y" | "z"): number =>
        (a![axis] - 2 * b![axis] + c![axis]) / h ** 2 +
        (axis === "y" ? AutoMovieCoreGravity.STANDARD : 0);
      for (const axis of ["x", "z"] as const)
        assert.ok(
          Math.abs(force(axis) * b!.y - force("y") * (b![axis] - point[axis])) <
            1e-2,
        );
    }
  });

  test("the body comes nearly to rest above the point that pushed it", () => {
    const landing: ILandingPressure = arrive({ x: 0, y: -2, z: 1 });
    const { point, way }: ILandingPressureCourse = prepareLandingPressure(landing);
    const h: number = 1e-4;
    assert.ok(Math.abs(landing.centre.z + way(1).z - point.z) < 0.05);
    assert.ok(Math.abs((way(1).z - way(1 - h).z) / h) < 0.1);
    // The ground must push ahead of a body to stop it.
    assert.ok(point.z > landing.centre.z);
  });

  test("a vertical arrival is pushed from under its mass centre", () => {
    const landing: ILandingPressure = arrive({ x: 0, y: -2, z: 0 });
    const { point, way }: ILandingPressureCourse = prepareLandingPressure(landing);
    assert.deepEqual(point, { x: landing.centre.x, y: 0, z: landing.centre.z });
    assert.equal(Math.hypot(way(0.5).x, way(0.5).z), 0);
  });
});

function arrive(velocity: IAutoMovieVector3): ILandingPressure {
  const centre: IAutoMovieVector3 = { x: 0.2, y: 1.05, z: -0.1 };
  const descent: ILandingDescentCourse | null = prepareLandingDescent({
    offset: centre.y - REST,
    velocity: velocity.y,
    travel: prepareLandingDescent.TRAVEL * REST,
    seconds: 1,
  });
  assert.ok(descent !== null);
  return { centre, velocity, rest: REST, descent, seconds: 1 };
}
