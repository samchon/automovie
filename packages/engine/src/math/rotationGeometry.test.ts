import { AutoMovieEngineMath as MathEngine } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";
import { AutoMovieEngineSweepRotation } from "../geometry/AutoMovieEngineSweepRotation";

const x = { x: 1, y: 0, z: 0 };
const y = { x: 0, y: 1, z: 0 };
const z = { x: 0, y: 0, z: 1 };
const zero = { x: 0, y: 0, z: 0 };
const identity = { ...zero, w: 1 };
const h = Math.SQRT1_2;
const turnRounding = 16 * Number.EPSILON;

describe("basis rotations", () => {
  test("converts orthonormal bases through both the trace and half-turn paths", () => {
    near(MathEngine.quaternionFromBasis(x, y, z), identity);
    near(MathEngine.quaternionFromBasis(y, { x: -1, y: 0, z: 0 }, z), { x: 0, y: 0, z: h, w: h });
    near(MathEngine.quaternionFromBasis(x, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: -1 }), { ...x, w: 0 });
  });

  test("writes a packed half-turn when the output overlaps both input axes", () => {
    const packed = new Float64Array([8, 0, -1, 0, -1, 0, 0, 0, 0, -1]);
    AutoMovieEngineSweepRotation.fromBasis(packed, 1, 4, 7, packed, 1);
    [-h, h, 0, 0].forEach((value, index) =>
      assert.ok(Math.abs(packed[index + 1]! - value) <= turnRounding),
    );
  });

  test("turns scaled directions and chooses the perpendicular axis for opposite directions", () => {
    const quarter = { x: 0, y: 0, z: h, w: h };
    const opposite = { x: -1, y: 0, z: 0 };
    const read = MathEngine.prepareRotationBetween({ x: 2, y: 0, z: 0 });
    near(read({ x: 0, y: 5, z: 0 }), quarter);
    near(read(opposite), { ...z, w: 0 });
    near(MathEngine.rotationBetween({ x: 2, y: 0, z: 0 }, { x: 0, y: 5, z: 0 }), quarter);
    near(MathEngine.rotationBetween(y, { x: 0, y: -1, z: 0 }), { x: 0, y: 0, z: -1, w: 0 });
    for (const [from, to] of [[x, x], [zero, x], [x, zero]] as const)
      near(MathEngine.rotationBetween(from, to), identity);
  });
});

describe("swing and twist", () => {
  test("isolates a twist and returns a pure swing at the undefined twist boundary", () => {
    const read = MathEngine.prepareDecomposeSwingTwist(y);
    const quarter = { x: 0, y: h, z: 0, w: h };
    const turn = read(quarter);
    near(turn.twist, quarter);
    near(turn.swing, identity);
    const half = { ...x, w: 0 };
    assert.equal(MathEngine.prepareSwingTwistComponent(y)(half), null);
    near(read(half).swing, half);
    near(read(half).twist, identity);
  });
});

function near(actual: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void {
  // q and -q represent the same rotation.
  const dot = actual.x * expected.x + actual.y * expected.y +
    actual.z * expected.z + actual.w * expected.w;
  const sign = Math.sign(dot);
  for (const component of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(sign * actual[component] - expected[component]) <= turnRounding);
}
