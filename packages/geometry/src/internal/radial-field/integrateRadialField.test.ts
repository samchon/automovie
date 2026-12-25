import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

  test("matches the polynomial moments of a centred square for each power, with no gradient", () => {
    // (1 - r^2)^p over the unit square about its centre: 5/6 for p = 1, 127/180
    // for p = 2 and 509/840 for p = 3.
    const square: IAutoMovieIntegrateRadialField.IProps = {
      polygon: [[0, 0], [1, 0], [1, 1], [0, 1]],
      sites: [{ x: 0.5, y: 0.5, z: 0 }],
      radius: 1,
      power: 2,
    };
    for (const [power, integral] of [[1, 5 / 6], [2, 127 / 180], [3, 509 / 840]] as const) {
      const result: IAutoMovieIntegrateRadialField.IOutput = integrateRadialField({ ...square, power });
      assert.ok(Math.abs(result.integral - integral) <= 1e-12, `p ${power}: ${result.integral}`);
      assert.equal(result.area, 1);
      assert.ok(result.gradient.every((component: number): boolean => Math.abs(component) <= 1e-12));
    }
    assert.deepEqual(integrateRadialField({ ...square, sites: [] }), { integral: 0, gradient: [0, 0], area: 1 });
  });

  test("scales a half disk's integral, gradient and area with the radius alone", () => {
    for (const r of [1, 1e-90, 1e100]) {
      const half: IAutoMovieIntegrateRadialField.IOutput = integrateRadialField({
        polygon: [[0, -2 * r], [2 * r, -2 * r], [2 * r, 2 * r], [0, 2 * r]],
        sites: [{ x: 0, y: 0, z: 0 }],
        radius: r,
        power: 2,
      });
      assert.ok(Math.abs(half.integral / (r * r) - Math.PI / 6) <= 1e-12, `r ${r} integral`);
      assert.ok(Math.abs(half.gradient[0] / r + 16 / 15) <= 1e-12 && Math.abs(half.gradient[1] / r) <= 1e-12, `r ${r} gradient`);
      assert.ok(Math.abs(half.area / (r * r) - 8) <= 1e-12, `r ${r} area`);
    }
  });

  test("refuses a squared radius outside binary64 and site clipping past finite arithmetic", () => {
    const square: IAutoMovieIntegrateRadialField.IProps = { polygon: [[0, 0], [1, 0], [1, 1], [0, 1]], sites: [{ x: 0.5, y: 0.5, z: 0 }], radius: 1, power: 2 };
    for (const radius of [Number.MIN_VALUE, 1e200]) assert.throws(() => integrateRadialField({ ...square, radius }), /squared-coordinate range/);
    assert.throws(
      () => integrateRadialField({ ...square, polygon: [[-1e300, -1], [1e300, -1], [1e300, 1], [-1e300, 1]], sites: [{ x: -1e120, y: 0, z: 0 }, { x: 1e120, y: 0, z: 0 }] }),
      /site clipping exceeds finite arithmetic/,
    );
  });

  test("ignores spheres that do not reach the plane and refuses a nonpositive radius or a power that is no positive whole number", () => {
    assert.deepEqual(integrateRadialField(props(HALF, [{ x: 0, y: 0, z: 1 }])), { integral: 0, gradient: [0, 0], area: 8 });
    assert.throws(() => integrateRadialField(props(HALF, [], 0)), /positive radius/);
    for (const power of [0, -1, 1.5])
      assert.throws(() => integrateRadialField({ ...props(HALF, []), power }), /positive whole power/);
  });
  test("takes a high power and more than 512 sites", () => {
    // Over the whole disk the integral of (1 - r^2)^p is pi / (p + 1).
    const whole: [number, number][] = [[-2, -2], [2, -2], [2, 2], [-2, 2]];
    const high = integrateRadialField({ ...props(whole, [{ x: 0, y: 0, z: 0 }]), power: 20 });
    assert.ok(Math.abs(high.integral - Math.PI / 21) <= 1e-13);
    const row: [number, number][] = [[-2, -2], [1202, -2], [1202, 2], [-2, 2]];
    const many = integrateRadialField(props(row, Array.from({ length: 600 }, (_: unknown, i: number) => ({ x: 2 * i, y: 0, z: 0 }))));
    assert.ok(Math.abs(many.integral - (600 * Math.PI) / 3) <= 1e-9);
  });
});
