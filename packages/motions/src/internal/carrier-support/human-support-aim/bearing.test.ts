import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { bearing } from "./bearing";

const FROM: IAutoMovieVector3 = { x: 1, y: 0.5, z: -2 };

/** The floor point at a distance along a heading from {@link FROM}. */
function along(heading: number, distance: number): IAutoMovieVector3 {
  const h: number = (heading * Math.PI) / 180;
  return {
    x: FROM.x + distance * Math.sin(h),
    y: 3,
    z: FROM.z + distance * Math.cos(h),
  };
}

describe("bearing", () => {
  test("reads a target's heading relative to the performer's", () => {
    for (const heading of [0, 30, -90, 170])
      for (const off of [0, 25, -60, 120])
        assert.ok(
          Math.abs(bearing(heading, FROM, along(heading + off, 2)) - off) < 1e-9,
          `${heading} ${off}`,
        );
  });

  test("ignores height and distance", () => {
    const near: number = bearing(40, FROM, along(75, 0.5));
    const far: number = bearing(40, { ...FROM, y: -4 }, along(75, 9));
    assert.ok(Math.abs(near - far) < 1e-9);
  });

  test("is positive toward the performer's left, world +X when facing +Z", () => {
    assert.ok(bearing(0, FROM, { x: FROM.x + 1, y: 0, z: FROM.z + 1 }) > 0);
    assert.ok(bearing(0, FROM, { x: FROM.x - 1, y: 0, z: FROM.z + 1 }) < 0);
  });
});
