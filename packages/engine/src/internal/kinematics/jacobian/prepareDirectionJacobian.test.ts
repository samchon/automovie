import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IJacobianVariable } from "./IJacobianVariable";
import { prepareDirectionJacobian } from "./prepareDirectionJacobian";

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

const DIRECTION: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

describe("prepareDirectionJacobian", () => {
  test("gives each joint's column axis x direction per degree, independent of origin", () => {
    // z x (0, 1, 0) = (-1, 0, 0) for both joints.
    compare(prepareDirectionJacobian({})(VARIABLES, DIRECTION), [
      [-R, 0],
      [-R, 0],
    ]);
  });

  test("folds a driven joint into its driver", () => {
    compare(prepareDirectionJacobian({ couplings: [{ driver: 0, driven: 1, ratio: -0.5 }] })(VARIABLES, DIRECTION), [
      [-R / 2, 0],
      [0, 0],
    ]);
  });
});
