import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { supportStations } from "./supportStations";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

// f(x) = 3x - 3x^2 on [0, 1].
const outline: IAutoMovieViewOutline.IOutline = {
  knots: [
    { site: "a", station: 0, value: 0 },
    { site: "b", station: 1, value: 0 },
  ],
  domain: [0, 1],
  ends: {},
  parameter: undefined,
  spline: { xs: [0, 1], ys: [0, 0], curvatures: [-6, -6] },
};

describe("supportStations", () => {
  test("bounds the station and support errors for a linear function of angle", () => {
    // s = 1 - cos(x). The derivative of s - x/2 vanishes at pi/6 and 5pi/6.
    const result = supportStations({
      ...outline,
      parameter: { type: "angle", bottom: 0, top: 2 },
      domain: [0, 2],
      knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 2, value: -Math.PI / 2 }],
      spline: { xs: [0, Math.PI], ys: [0, -Math.PI / 2], curvatures: [0, 0] },
    }, 1, 1, [0, 2]);
    assert.ok(result.success);
    assert.equal(result.value.length, 4);
    for (const [i, angle] of [Math.PI / 6, 5 * Math.PI / 6].entries()) {
      const target = 1 - Math.cos(angle);
      const s = result.value[i + 1]!;
      // Unit slope bound for station and unit second derivative bound for support.
      const dx = Math.PI * 1e-6;
      assert.ok(Math.abs(s - target) <= dx);
      assert.ok(Math.abs(s - Math.acos(1 - s) / 2 - (target - angle / 2)) <= dx ** 2 / 2);
    }
  });

  test("returns the ends of a domain whose stations share one angle", () => {
    // Neighbouring numbers lie twice as far apart above one, so many pairs of stations share an angle.
    for (let i = 0; i < 64; i++) {
      const domain: [number, number] = [0.9 + i * 2 ** -53, 0.9 + (i + 1) * 2 ** -53];
      assert.deepEqual(supportStations({
        ...outline,
        parameter: { type: "angle", bottom: 0, top: 2 },
        domain: [0, 2],
        knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 2, value: -Math.PI / 2 }],
        spline: { xs: [0, Math.PI], ys: [0, -Math.PI / 2], curvatures: [0, 0] },
      }, 1, 1, domain), { success: true, value: domain });
    }
  });

  test("maximizes a quintic against its independently specified linear tilt", () => {
    // 5s/16 - s^5 has one interior maximum at s = 1/2, of height 1/8.
    const result = supportStations({
      ...outline,
      knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 1, value: -1 }],
      hermite: {
        xs: [0, 1], ys: [0, -1], first: [0, -5], second: [0, -20],
        coefficients: [[0, 0, 0, 0, -1]],
      },
    }, 5 / 16, 1, [0, 1]);
    assert.ok(result.success);
    assert.equal(result.value.length, 3);
    const station = result.value[1]!;
    assert.ok(Math.abs(station - 0.5) < 1e-12);
    assert.ok(Math.abs(5 * station / 16 - station ** 5 - 0.125) < 1e-12);
  });

  test("adds the stationary point of slope s + k f(s) to the domain ends", () => {
    // d/ds (k f) = 3 - 6s vanishes at 1/2; with slope 1, 4 - 6s at 2/3.
    assert.deepEqual(supportStations(outline, 0, 1, [0, 1]), {
      success: true,
      value: [0, 0.5, 1],
    });
    const tilted = supportStations(outline, 1, 1, [0, 1]);
    assert.ok(tilted.success);
    assert.equal(tilted.value.length, 3);
    assert.ok(Math.abs(tilted.value[1]! - 2 / 3) < 1e-12);
  });

  test("keeps only roots inside the subdomain", () => {
    assert.deepEqual(supportStations(outline, 0, 1, [0.6, 1]), {
      success: true,
      value: [0.6, 1],
    });
  });

  test("refuses an empty or foreign domain", () => {
    const reason: string =
      "affine source support needs coefficients and an increasing closed domain within its source knots";
    for (const domain of [[0.5, 0.5], [-1, 0.5]] as const) {
      const result: ReturnType<typeof supportStations> = supportStations(outline, 0, 1, domain);
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.deepEqual(result.errors.map((error) => [error.kind, error.severity, error.reason]), [
        ["surface", "error", reason],
      ]);
    }
  });

  test("locates subdomain spans in O(log N) instead of scanning all N spans and knots (NM17)", () => {
    const measureReads = (n: number): number => {
      let reads: number = 0;
      const xsRaw: number[] = Array.from({ length: n + 1 }, (_: unknown, i: number) => i);
      const ys: number[] = new Array<number>(n + 1).fill(0);
      const curvatures: number[] = new Array<number>(n + 1).fill(-6);
      const knotsRaw = xsRaw.map((s) => ({ site: `s${s}`, station: s, value: 0 }));
      const xs = new Proxy(xsRaw, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) reads += 1;
          return Reflect.get(target, prop, receiver);
        },
      });
      const knots = new Proxy(knotsRaw, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) reads += 1;
          return Reflect.get(target, prop, receiver);
        },
      });
      const big: IAutoMovieViewOutline.IOutline = {
        knots,
        domain: [0, n],
        ends: {},
        parameter: undefined,
        spline: { xs, ys, curvatures },
      };
      const mid: number = n / 2;
      const res = supportStations(big, 0, 1, [mid, mid + 1]);
      assert.ok(res.success);
      assert.deepEqual(res.value, [mid, mid + 0.5, mid + 1]);
      return reads;
    };
    const r200: number = measureReads(200);
    const r400: number = measureReads(400);
    assert.ok(r400 <= 80, `expected <= 80 reads for 1-span subdomain on N=400, got ${r400} (N=200: ${r200})`);
  });
});
