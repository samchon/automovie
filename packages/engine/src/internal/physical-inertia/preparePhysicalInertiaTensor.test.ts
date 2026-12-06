import type { IAutoMovieCombinePhysicalMassProperties, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalInertiaTensor } from "./preparePhysicalInertiaTensor";

const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function matrix(actual: readonly number[][], expected: readonly number[][]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, row] of actual.entries())
    for (const [j, value] of row.entries())
      assert.ok(Math.abs(value - expected[i]![j]!) <= 1e-12, `entry ${i}, ${j}: ${value} vs ${expected[i]![j]}`);
}

describe("preparePhysicalInertiaTensor", () => {
  it("sums each part's rotated moments and its parallel-axis term at the current placement", () => {
    const part: IAutoMovieCombinePhysicalMassProperties.IPart = {
      mass: 2,
      inertia: { x: 1, y: 2, z: 4 },
      centerOfMass: { x: 1, y: 2, z: 3 },
      inertiaRotation: identity,
    };
    const read = preparePhysicalInertiaTensor([part]);
    // diag(1, 2, 4) + 2 (14 E - d dᵀ), d = (1, 2, 3).
    matrix(read([part], origin), [[27, -4, -6], [-4, 22, -12], [-6, -12, 14]]);
    const h: number = Math.SQRT1_2;
    // A quarter turn about z swaps the x and y moments.
    matrix(read([{ ...part, inertiaRotation: { x: 0, y: 0, z: h, w: h } }], origin), [[28, -4, -6], [-4, 21, -12], [-6, -12, 14]]);
    // About (0, 1, 0) for a centre at (1, 0, 0): d = (1, -1, 0).
    matrix(read([{ ...part, centerOfMass: { x: 1, y: 0, z: 0 } }], { x: 0, y: 1, z: 0 }), [[3, 2, 0], [2, 4, 0], [0, 0, 8]]);
  });

  it("combines point masses and returns zero for an empty assembly", () => {
    const mass = { mass: 1, inertia: origin };
    matrix(
      preparePhysicalInertiaTensor([mass, mass])(
        [{ centerOfMass: { x: 0, y: 0, z: 2 }, inertiaRotation: identity }, { centerOfMass: { x: 1, y: 0, z: 0 }, inertiaRotation: identity }],
        origin,
      ),
      [[4, 0, 0], [0, 5, 0], [0, 0, 1]],
    );
    matrix(preparePhysicalInertiaTensor([])([], origin), [[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
  });

  it("returns a fresh tensor each read and keeps the masses captured at preparation", () => {
    const part = { mass: 1, inertia: { x: 2, y: 3, z: 4 } };
    const placed = [{ centerOfMass: origin, inertiaRotation: identity }];
    const read = preparePhysicalInertiaTensor([part]);
    const first = read(placed, origin);
    first[0]![0] = 123;
    part.mass = 100;
    matrix(read(placed, origin), [[2, 0, 0], [0, 3, 0], [0, 0, 4]]);
  });
});
