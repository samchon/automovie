import { AutoMovieEnginePhysicalInertiaTensor as Tensor } from "@automovie/engine";
import type { IAutoMovieCombinePhysicalMassProperties, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";

const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const identity: Tensor.IPlacement["inertiaRotation"] = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareCompute", () => {
  it("prepares changed moments and mass while reading the current placement", () => {
    const part: IAutoMovieCombinePhysicalMassProperties.IPart = {
      mass: 2,
      inertia: { x: 1, y: 2, z: 4 },
      centerOfMass: { x: 1, y: 2, z: 3 },
      inertiaRotation: identity,
    };
    const read = Tensor.prepareCompute([part]);
    const first = read([part], origin);
    const expected = [[27, -4, -6], [-4, 22, -12], [-6, -12, 14]];
    matrix(first, expected);

    const h = Math.SQRT1_2;
    part.inertiaRotation = { x: 0, y: 0, z: h, w: h };
    matrix(read([part], origin), [[28, -4, -6], [-4, 21, -12], [-6, -12, 14]]);
    part.inertia.x = 3;
    part.mass = 4;
    const updated = Tensor.prepareCompute([part]);
    matrix(updated([part], origin), [[54, -8, -12], [-8, 43, -24], [-12, -24, 24]]);
    part.centerOfMass = { x: 1, y: 0, z: 0 };
    const reference: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const turned = [[6, 4, 0], [4, 7, 0], [0, 0, 12]];
    const current = updated([part], reference);
    matrix(current, turned);
    matrix(first, expected);
    current[0]![1] = 123;
    const replay = updated([part], reference);
    matrix(replay, turned);
    assert.notEqual(replay[0], current[0]);
    assert.equal(current[0]![1], 123);
  });

  it("combines point masses and returns zero for an empty assembly", () => {
    const mass: Tensor.IMass = { mass: 1, inertia: origin };
    const a: Tensor.IPlacement = {
      centerOfMass: { x: 0, y: 0, z: 2 },
      inertiaRotation: identity,
    };
    const b: Tensor.IPlacement = {
      centerOfMass: { x: 1, y: 0, z: 0 },
      inertiaRotation: identity,
    };
    matrix(Tensor.prepareCompute([mass, mass])([a, b], origin), [[4, 0, 0], [0, 5, 0], [0, 0, 1]]);
    matrix(Tensor.prepareCompute([])([], origin), [[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
  });

  it("uses the moment captured at preparation even for accessor inputs", () => {
    let moment = 2;
    const mass: Tensor.IMass = {
      mass: 1,
      inertia: {
        get x() {
          const value = moment;
          moment = 100;
          return value;
        },
        y: 3,
        z: 4,
      },
    };
    const placed: Tensor.IPlacement = { centerOfMass: origin, inertiaRotation: identity };
    const first = Tensor.prepareCompute([mass])([placed], origin);
    const second = Tensor.prepareCompute([mass])([placed], origin);
    matrix(first, [[2, 0, 0], [0, 3, 0], [0, 0, 4]]);
    matrix(second, [[100, 0, 0], [0, 3, 0], [0, 0, 4]]);
  });
});

function matrix(actual: readonly number[][], expected: readonly number[][]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, row] of actual.entries()) {
    assert.equal(row.length, expected[i]!.length);
    for (const [j, value] of row.entries())
      assert.ok(Math.abs(value - expected[i]![j]!) <= 1e-12, `entry ${i}, ${j}: ${value} vs ${expected[i]![j]}`);
  }
}
