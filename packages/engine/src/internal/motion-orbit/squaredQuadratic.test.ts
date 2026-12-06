import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { squaredQuadratic } from "./squaredQuadratic";

describe("squaredQuadratic", () => {
  test("expands |a + b u + c u²|² in ascending powers", () => {
    const a = { x: 1, y: 2, z: 0 };
    const b = { x: 0, y: -1, z: 3 };
    const c = { x: 2, y: 0, z: 1 };
    const coefficients: number[] = squaredQuadratic(a, b, c);
    for (const u of [0, 0.5, 2, -1.5]) {
      const v = { x: a.x + b.x * u + c.x * u * u, y: a.y + b.y * u + c.y * u * u, z: a.z + b.z * u + c.z * u * u };
      const polynomial: number = coefficients.reduceRight((sum: number, k: number): number => sum * u + k, 0);
      assert.equal(polynomial, v.x * v.x + v.y * v.y + v.z * v.z);
    }
  });
});
