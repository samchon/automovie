import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction, toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { evaluateCubic } from "./evaluateCubic";
import { vector } from "./vector";

describe("evaluateCubic", () => {
  test("evaluates a + b u + c u^2 + d u^3 per component", () => {
    const cubic = [
      vector({ x: 1, y: 0, z: -2 }),
      vector({ x: 2, y: 1, z: 0 }),
      vector({ x: -1, y: 0, z: 4 }),
      vector({ x: 0.5, y: 0, z: 1 }),
    ] as const;
    const at = (u: number) => evaluateCubic(cubic, toMotionKeyFraction(u)).map((p) => roundMotionKeyFraction(p));
    assert.deepEqual(at(0), [1, 0, -2]);
    assert.deepEqual(at(1), [1 + 2 - 1 + 0.5, 1, -2 + 4 + 1]);
    assert.deepEqual(at(0.5), [1 + 1 - 0.25 + 0.0625, 0.5, -2 + 1 + 0.125]);
  });
});
