import type { IAutoMovieCombinePhysicalMassProperties, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { maximumAirborneShapeTurn } from "./maximumAirborneShapeTurn";

const turn = (axis: "x" | "y" | "z", angle: number): IAutoMovieQuaternion => ({
  x: 0,
  y: 0,
  z: 0,
  [axis]: Math.sin(angle / 2),
  w: Math.cos(angle / 2),
});
const body = (rotations: readonly IAutoMovieQuaternion[]) => ({
  centre: { x: 0, y: 0, z: 0 },
  parts: rotations.map(
    (inertiaRotation: IAutoMovieQuaternion): IAutoMovieCombinePhysicalMassProperties.IPart => ({
      mass: 1,
      centerOfMass: { x: 0, y: 0, z: 0 },
      inertia: { x: 1, y: 1, z: 1 },
      inertiaRotation,
    }),
  ),
});

describe("maximumAirborneShapeTurn", (): void => {
  test("is the largest angle between matching principal frames", (): void => {
    const angle: number = maximumAirborneShapeTurn(
      body([turn("x", 0), turn("y", 0)]),
      body([turn("y", Math.PI / 6), turn("x", Math.PI / 2)]),
    );
    assert.ok(Math.abs(angle - Math.PI / 2) < 1e-12);
  });

  test("is zero for equal frames, including a negated quaternion", (): void => {
    const q: IAutoMovieQuaternion = turn("z", 1);
    const negated: IAutoMovieQuaternion = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
    assert.ok(maximumAirborneShapeTurn(body([q]), body([negated])) < 1e-7);
    assert.equal(maximumAirborneShapeTurn(body([]), body([])), 0);
  });
});
