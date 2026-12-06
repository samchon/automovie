import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { prepareSlerp } from "./prepareSlerp";

const near = (q: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void => {
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(q[key] - expected[key]) <= 1e-15, `${key}: ${q[key]}`);
};

describe("prepareSlerp", () => {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const quarter: IAutoMovieQuaternion = {
    x: 0,
    y: 0,
    z: Math.SQRT1_2,
    w: Math.SQRT1_2,
  };
  const eighth: IAutoMovieQuaternion = {
    x: 0,
    y: 0,
    z: Math.sin(Math.PI / 8),
    w: Math.cos(Math.PI / 8),
  };

  test("halves a quarter turn into an eighth turn", () => {
    near(prepareSlerp(identity, quarter)(0.5), eighth);
  });

  test("takes the shorter arc to the negated endpoint", () => {
    near(
      prepareSlerp(identity, { x: -0, y: -0, z: -Math.SQRT1_2, w: -Math.SQRT1_2 })(0.5),
      eighth,
    );
  });

  test("reaches both endpoints", () => {
    const read: (ratio: number) => IAutoMovieQuaternion = prepareSlerp(identity, quarter);
    near(read(0), identity);
    near(read(1), quarter);
  });

  test("returns unit rotations between near-coincident endpoints", () => {
    const tiny: IAutoMovieQuaternion = {
      x: 0,
      y: 0,
      z: Math.sin(1e-7),
      w: Math.cos(1e-7),
    };
    const q: IAutoMovieQuaternion = prepareSlerp(identity, tiny)(0.5);
    assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) <= 2e-16);
    assert.ok(Math.abs(q.z - Math.sin(5e-8)) <= 1e-15);
  });

  test("snapshots its endpoints", () => {
    const end: IAutoMovieQuaternion = { ...quarter };
    const read: (ratio: number) => IAutoMovieQuaternion = prepareSlerp(identity, end);
    end.z = 0;
    end.w = 1;
    near(read(1), quarter);
  });
});
