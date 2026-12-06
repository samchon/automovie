import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IJacobianCoupling } from "./IJacobianCoupling";
import type { IJacobianVariable } from "./IJacobianVariable";
import { preparePointJacobian } from "./preparePointJacobian";

const R: number = Math.PI / 180;
const AXIS: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
// Two revolute joints about +z, at (2, 1, 3) and (4, 1, 3).
const VARIABLES: IJacobianVariable[] = [
  { axis: AXIS, origin: { x: 2, y: 1, z: 3 } },
  { axis: AXIS, origin: { x: 4, y: 1, z: 3 } },
];

function compare(actual: IAutoMovieVector3[], expected: readonly [number, number][]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, [x, y]] of expected.entries()) {
    assert.ok(Math.abs(actual[i]!.x - x) <= 1e-12);
    assert.ok(Math.abs(actual[i]!.y - y) <= 1e-12);
    assert.ok(Math.abs(actual[i]!.z) <= 1e-12);
  }
}

const POINT: IAutoMovieVector3 = { x: 4, y: 3, z: 3 };

describe("preparePointJacobian", () => {
  test("gives each joint's column axis x lever per degree", () => {
    // Levers (2, 2, 0) and (0, 2, 0): z x (2, 2, 0) = (-2, 2, 0), z x (0, 2, 0) = (-2, 0, 0).
    compare(preparePointJacobian({})(VARIABLES, POINT), [
      [-2 * R, 2 * R],
      [-2 * R, 0],
    ]);
  });

  test("folds a driven joint into its driver by the ratio read when prepared", () => {
    const coupling: IJacobianCoupling = { driver: 0, driven: 1, ratio: -0.5 };
    const coupled = preparePointJacobian({ couplings: [coupling] });
    coupling.ratio = 3;
    // (-2, 2) - 0.5 (-2, 0) = (-1, 2); the driven column is zero.
    compare(coupled(VARIABLES, POINT), [
      [-R, 2 * R],
      [0, 0],
    ]);
  });
});
