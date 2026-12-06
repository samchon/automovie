import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction, toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { Cubic } from "./Cubic";
import type { FractionVector } from "./FractionVector";
import type { IAffineCenterPath } from "./IAffineCenterPath";
import type { IHermiteCell } from "./IHermiteCell";
import type { IHermiteCenterPath } from "./IHermiteCenterPath";
import { restrictCenter } from "./restrictCenter";
import { vector } from "./vector";

const plain = (v: FractionVector): number[] => v.map((p) => roundMotionKeyFraction(p));
const fraction = toMotionKeyFraction;
const triple = (x: number, y: number, z: number): FractionVector => vector({ x, y, z });

// p(u) = a + b u + c u² + d u³ per axis over a 4 s cell starting at 0.
const A = [1, 0, 0];
const B = [2, 1, 0];
const C = [0, 3, -1];
const D = [1, 0, 2];
const CELL: IHermiteCell = {
  start: 0,
  end: 4,
  epoch: fraction(0),
  duration: fraction(4),
  coefficients: [triple(1, 0, 0), triple(2, 1, 0), triple(0, 3, -1), triple(1, 0, 2)] as Cubic,
};
const HERMITE: IHermiteCenterPath = {
  type: "polynomial-translation",
  interval: { start: 0, end: 4 },
  at: () => undefined,
  cells: [CELL],
};

describe("restrictCenter", () => {
  test("restricts an affine path to its start point and the velocity over the span", () => {
    const affine: IAffineCenterPath = {
      type: "affine",
      interval: { start: 0, end: 10 },
      velocity: triple(1, 2, 0),
      at: (t: number) => triple(t, 2 * t, 5),
    };
    const [a, b, c, d] = restrictCenter(affine, undefined, 3, fraction(3), fraction(2));
    assert.deepEqual(plain(a), [3, 6, 5]);
    assert.deepEqual(plain(b), [2, 4, 0]);
    assert.deepEqual(plain(c), [0, 0, 0]);
    assert.deepEqual(plain(d), [0, 0, 0]);
  });

  test("keeps the cell's own coefficients over the whole cell", () => {
    assert.equal(restrictCenter(HERMITE, CELL, 0, fraction(0), fraction(4)), CELL.coefficients);
  });

  test("substitutes u = shift + scale·v into the cell's power form", () => {
    // The window [1, 3] s is u = 1/4 + v/2.
    const u = 0.25;
    const s = 0.5;
    const [q0, q1, q2, q3] = restrictCenter(HERMITE, CELL, 1, fraction(1), fraction(2));
    const axes = [0, 1, 2];
    assert.deepEqual(plain(q0), axes.map((i) => A[i]! + B[i]! * u + C[i]! * u * u + D[i]! * u * u * u));
    assert.deepEqual(plain(q1), axes.map((i) => s * (B[i]! + 2 * C[i]! * u + 3 * D[i]! * u * u)));
    assert.deepEqual(plain(q2), axes.map((i) => s * s * (C[i]! + 3 * D[i]! * u)));
    assert.deepEqual(plain(q3), axes.map((i) => s * s * s * D[i]!));
  });
});
