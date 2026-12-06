import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanBalance, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { braceSupportShift } from "./braceSupportShift";

describe("braceSupportShift", () => {
  const left: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const back: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  function square(x0: number, x1: number, z0: number, z1: number): IAutoMovieVector3[] {
    return [
      { x: x0, y: 0, z: z0 },
      { x: x1, y: 0, z: z0 },
      { x: x1, y: 0, z: z1 },
      { x: x0, y: 0, z: z1 },
    ];
  }
  // An entry whose mass centre stands outside its own points keeps no reach.
  const outside: IAutoMovieMotionHumanBalance.ISupport = {
    centre: { x: 5, y: 0.9, z: 5 },
    points: square(-0.1, 0.1, -0.1, 0.1),
  };
  function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-9, `${axis}: ${actual[axis]} vs ${expected[axis]}`);
  }

  test("asks no shift of a set that has no area", () => {
    const set: IAutoMovieMotionHumanBalance.ISupport = {
      centre: { x: 0, y: 0.9, z: 0 },
      points: [{ x: -0.3, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }],
    };
    assert.deepEqual(braceSupportShift(outside, set, left, back, 1), { x: 0, y: 0, z: 0 });
  });

  test("aims at the set hull's area centroid when no reach is kept", () => {
    // A 2 m by 1 m rectangle centred 0.2 m along x and 0.1 m along z from the trial centre.
    const set: IAutoMovieMotionHumanBalance.ISupport = {
      centre: { x: 0, y: 0.9, z: 0 },
      points: square(-0.8, 1.2, -0.4, 0.6),
    };
    close(braceSupportShift(outside, set, left, back, 2), { x: 0.2, y: 0, z: 0.1 });
  });

  test("stops at the disc's rim along the way to a centroid beyond it", () => {
    const set: IAutoMovieMotionHumanBalance.ISupport = {
      centre: { x: 0, y: 0.9, z: 0 },
      points: square(-0.6, 1, -0.5, 0.5),
    };
    close(braceSupportShift(outside, set, left, back, 0.1), { x: 0.1, y: 0, z: 0 });
  });

  test("keeps each kept reach inside the set by moving the edges it crosses inward", () => {
    // The entry centre stands 0.2 m from its +x exit, 0.8 m from its -x exit and
    // 0.5 m from its back exit, so the set keeps x in [0.3 + slip, 1.3 - slip] and
    // z at or ahead of slip; the centroid (0.5, 0) is nearest at (0.5, slip).
    const entry: IAutoMovieMotionHumanBalance.ISupport = {
      centre: { x: 0.3, y: 0.9, z: 0 },
      points: square(-0.5, 0.5, -0.5, 0.5),
    };
    const set: IAutoMovieMotionHumanBalance.ISupport = {
      centre: { x: 0, y: 0.9, z: 0 },
      points: square(-0.5, 1.5, -0.5, 0.5),
    };
    close(braceSupportShift(entry, set, left, back, 2), {
      x: 0.5,
      y: 0,
      z: AutoMovieEngineFilmTolerance.SLIP,
    });
  });
});
