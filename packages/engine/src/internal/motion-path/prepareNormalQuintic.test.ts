import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareNormalQuintic } from "./prepareNormalQuintic";

describe("prepareNormalQuintic", () => {
  test("reads (r(u) - p) . r'(u) by ascending powers", () => {
    const cubic = { x: [0, 1, 2, -1], y: [1, 0, -1, 0.5], z: [2, 3, 0, 0] };
    const point = { x: 0.5, y: -1, z: 4 };
    const quintic: number[] = prepareNormalQuintic(cubic)(point);
    assert.equal(quintic.length, 6);
    const at = (c: readonly number[], u: number): number => c[0]! + u * (c[1]! + u * (c[2]! + u * c[3]!));
    const slope = (c: readonly number[], u: number): number => c[1]! + u * (2 * c[2]! + 3 * u * c[3]!);
    for (const u of [0, 0.3, 0.9]) {
      const expected: number =
        (at(cubic.x, u) - point.x) * slope(cubic.x, u) +
        (at(cubic.y, u) - point.y) * slope(cubic.y, u) +
        (at(cubic.z, u) - point.z) * slope(cubic.z, u);
      assert.ok(Math.abs(quintic.reduceRight((sum, k) => sum * u + k, 0) - expected) < 1e-12);
    }
  });

  test("vanishes at the foot of the perpendicular on a straight segment", () => {
    const quintic: number[] = prepareNormalQuintic({ x: [0, 4, 0, 0], y: [0, 0, 0, 0], z: [0, 0, 0, 0] })({ x: 1, y: 3, z: 0 });
    // (4u - 1) 4 = 0 at u = 1/4.
    assert.deepEqual(quintic, [-4, 16, 0, 0, 0, 0]);
  });
});
