import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieIntegrateRadialField } from "@automovie/interface";
import { integrateRadialField } from "./integrateRadialField";

const HALF: [number, number][] = [[0, -2], [2, -2], [2, 2], [0, 2]];
const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-14 * Math.max(1, Math.abs(b));
const props = (polygon: [number, number][], sites: { x: number; y: number; z: number }[], radius: number = 1) =>
  ({ polygon, sites, radius, power: 2 }) as unknown as IAutoMovieIntegrateRadialField.IProps;

describe("integrateRadialField", () => {
  test("integrates one site over the footprint in either winding and reports its area", () => {
    for (const polygon of [HALF, [...HALF].reverse()]) {
      const result: IAutoMovieIntegrateRadialField.IOutput = integrateRadialField(props(polygon, [{ x: 0, y: 0, z: 0 }]));
      assert.ok(close(result.integral, Math.PI / 6));
      assert.equal(result.area, 8);
    }
  });

  test("splits the footprint between sites so coincident spheres count once", () => {
    const one = integrateRadialField(props(HALF, [{ x: 0, y: 0, z: 0 }]));
    const twice = integrateRadialField(props(HALF, [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }]));
    assert.equal(twice.integral, one.integral);
    // Two spheres far apart each keep their own half of the plane.
    const far = integrateRadialField(props([[-10, -2], [10, -2], [10, 2], [-10, 2]], [{ x: -5, y: 0, z: 0 }, { x: 5, y: 0, z: 0 }]));
    assert.ok(close(far.integral, (2 * Math.PI) / 3));
  });

  test("ignores spheres that do not reach the plane and refuses a nonpositive radius or too many sites", () => {
    assert.deepEqual(integrateRadialField(props(HALF, [{ x: 0, y: 0, z: 1 }])), { integral: 0, gradient: [0, 0], area: 8 });
    assert.throws(() => integrateRadialField(props(HALF, [], 0)), /positive radius/);
    assert.throws(() => integrateRadialField(props(HALF, Array.from({ length: 513 }, () => ({ x: 0, y: 0, z: 0 })))), /at most 512/);
  });
});
