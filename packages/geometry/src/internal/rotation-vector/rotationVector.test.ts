import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { inverseLeftJacobian } from "./inverseLeftJacobian";
import { leftJacobian } from "./leftJacobian";
import { leftJacobianOfTurn } from "./leftJacobianOfTurn";
import { turnOfVector } from "./turnOfVector";
import { vectorOfTurn } from "./vectorOfTurn";

/** The angles whose quarter turns were taken out. */
const REDUCED: number[] = vi.hoisted(() => []);
vi.mock(import("../binary64/binary64Operations/reduceAngle"), async (load) => {
  const { reduceAngle } = await load();
  return {
    reduceAngle(x: number, out: Float64Array): number {
      REDUCED.push(x);
      return reduceAngle(x, out);
    },
  };
});

const AXES: readonly (readonly [number, number, number])[] = [[1, 0, 0], [0, -1, 0], [0.6, 0, 0.8], [2 / 7, -3 / 7, 6 / 7]];

describe("Turns as rotation vectors", (): void => {
  const turn = (x: number, y: number, z: number): Float64Array => {
    const out: Float64Array = new Float64Array(4);
    turnOfVector(x, y, z, out, 0);
    return out;
  };
  const near = (actual: ArrayLike<number>, expected: readonly number[], error: number): void =>
    expected.forEach((value, index) => assert.ok(Math.abs((actual[index] ?? Number.NaN) - value) <= error, `${index}: ${actual[index]} for ${value}`));

  test("a quarter turn about z", (): void => {
    near(turn(0, 0, Math.PI / 2), [0, 0, Math.SQRT1_2, Math.SQRT1_2], 2e-16);
  });

  test("the sine and the cosine of the half angle come from one reduction", (): void => {
    REDUCED.length = 0;
    turn(0.4, -2.1, 1.2);
    // A vector of the length 7, whose half is 3.5.
    turn(2, -3, 6);
    assert.equal(REDUCED.length, 2);
    assert.equal(REDUCED[1], 3.5);
  });

  test("the matrix is read from the turn without another angle", (): void => {
    const [made, matrix]: Float64Array[] = [turn(2, -3, 6), new Float64Array(9)];
    REDUCED.length = 0;
    leftJacobianOfTurn(2, -3, 6, made!, 0, matrix!, 0);
    assert.equal(REDUCED.length, 0);
    // The turn about the vector leaves the vector as it is, and so does the matrix.
    near([0, 3, 6].map((row) => 2 * matrix![row]! - 3 * matrix![row + 1]! + 6 * matrix![row + 2]!), [2, -3, 6], 1e-14);
    leftJacobian(2, -3, 6, matrix!, 0);
    assert.equal(REDUCED.length, 1);
  });

  test("a vector comes back from its turn up to half a turn, and from its other sign", (): void => {
    for (const angle of [0, 1e-200, 1e-9, 0.05, 1, 3, Math.PI - 1e-9, Math.PI])
      for (const [x, y, z] of AXES) {
        const [a, b, c, d] = turn(angle * x, angle * y, angle * z);
        const out: Float64Array = new Float64Array(6);
        vectorOfTurn(a ?? 0, b ?? 0, c ?? 0, d ?? 0, out, 0);
        near(out, [angle * x, angle * y, angle * z], 1e-15 * Math.max(1, angle));
        if (angle > 3.1) continue;
        vectorOfTurn(-(a ?? 0), -(b ?? 0), -(c ?? 0), -(d ?? 0), out, 3);
        near(out.subarray(3), [angle * x, angle * y, angle * z], 1e-15 * Math.max(1, angle));
      }
  });

  test("beyond half a turn the shorter vector is answered", (): void => {
    const [a, b, c, d] = turn(0, 4, 0);
    const out: Float64Array = new Float64Array(3);
    vectorOfTurn(a ?? 0, b ?? 0, c ?? 0, d ?? 0, out, 0);
    near(out, [0, 4 - 2 * Math.PI, 0], 1e-15);
  });

  test("the matrix is the change of the turn, and its inverse undoes it", (): void => {
    const step: number = 1e-5;
    for (const angle of [0, 1e-6, 0.0999, 0.1001, 1.5, Math.PI, 5])
      for (const [x, y, z] of AXES) {
        const [vx, vy, vz] = [angle * x, angle * y, angle * z];
        const [matrix, inverse] = [new Float64Array(9), new Float64Array(9)];
        leftJacobian(vx, vy, vz, matrix, 0);
        inverseLeftJacobian(vx, vy, vz, inverse, 0);
        for (let column: number = 0; column < 3; column += 1) {
          const at = (by: number): Float64Array => turn(vx + (column === 0 ? by : 0), vy + (column === 1 ? by : 0), vz + (column === 2 ? by : 0));
          // The turn from one side of the pose to the other is the later one after the inverse of the earlier.
          const [p, q] = [at(step), at(-step)];
          const [a = 0, b = 0, c = 0, d = 0] = p;
          const [e = 0, f = 0, g = 0, h = 0] = q;
          const out: Float64Array = new Float64Array(3);
          vectorOfTurn(a * h - d * e - b * g + c * f, b * h - d * f - c * e + a * g, c * h - d * g - a * f + b * e, d * h + a * e + b * f + c * g, out, 0);
          near([0, 1, 2].map((row) => matrix[3 * row + column] ?? Number.NaN), [...out].map((value) => value / (2 * step)), 1e-9);
          near(
            [0, 1, 2].map((row) => [0, 1, 2].reduce((sum, inner) => sum + (inverse[3 * row + inner] ?? 0) * (matrix[3 * inner + column] ?? 0), 0)),
            [0, 1, 2].map((row) => (row === column ? 1 : 0)), 1e-13,
          );
        }
      }
  });
});

test("the supplied turn can overlap its Jacobian at either side of the series boundary", () => {
  for (const z of [-0, 0, 0.1 - Number.EPSILON, 0.1, 0.1 + Number.EPSILON, Math.PI]) {
    const together = new Float64Array(13).fill(42);
    const separate = together.slice();
    const turn = new Float64Array(4);
    turnOfVector(-0, 0, z, together, 3);
    turnOfVector(-0, 0, z, turn, 0);
    leftJacobianOfTurn(-0, 0, z, together, 3, together, 2);
    leftJacobianOfTurn(-0, 0, z, turn, 0, separate, 2);
    assert.deepEqual(together, separate);
    assert.equal(together[10], 1);
    assert.equal(together[2], together[6]);
    assert.ok(Math.abs(together[3]! + together[5]!) <= Number.EPSILON);
  }
});
