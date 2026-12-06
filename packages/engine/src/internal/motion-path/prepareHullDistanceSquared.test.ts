import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHullDistanceSquared } from "./prepareHullDistanceSquared";

describe("prepareHullDistanceSquared", () => {
  test("adds the squared gaps on each axis to a line's box", () => {
    const hull = prepareHullDistanceSquared({ x: [0, 3, 0, 0], y: [0, 0, 0, 0], z: [0, 0, 0, 0] });
    assert.equal(hull({ x: 5, y: 2, z: 0 }), 8);
    assert.equal(hull({ x: 1, y: 0, z: 0 }), 0);
  });

  test("never exceeds the squared distance to the cubic itself", () => {
    const cubic = { x: [0, 1, 2, -1], y: [1, -2, 3, 0.5], z: [0, 0.5, 0, 0] };
    const hull = prepareHullDistanceSquared(cubic);
    const at = (c: readonly number[], u: number): number => c[0]! + u * (c[1]! + u * (c[2]! + u * c[3]!));
    for (const point of [{ x: 3, y: 4, z: -1 }, { x: -2, y: 0, z: 2 }, { x: 0.5, y: 1, z: 0.1 }]) {
      let nearest: number = Infinity;
      for (let k = 0; k <= 1000; ++k) {
        const u: number = k / 1000;
        nearest = Math.min(nearest, (at(cubic.x, u) - point.x) ** 2 + (at(cubic.y, u) - point.y) ** 2 + (at(cubic.z, u) - point.z) ** 2);
      }
      assert.ok(hull(point) <= nearest + 1e-12);
    }
  });
});
