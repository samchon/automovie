import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { distanceStations } from "./distanceStations";
import { readMissingGeometryRefusal } from "../../test/engine/geometry/readMissingGeometryRefusal";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

// The graph y = s on [0, 2].
const line: IAutoMovieViewOutline.IOutline = {
  knots: [
    { site: "a", station: 0, value: 0 },
    { site: "b", station: 2, value: 2 },
  ],
  domain: [0, 2],
  ends: {},
  parameter: undefined,
  spline: { xs: [0, 2], ys: [0, 2], curvatures: [0, 0] },
};

describe("distanceStations", () => {
  test("finds the nearest station on the parabola y = s²", () => {
    // For target (3/4, 0), half the squared distance has derivative
    // 2s³ + s - 3/4, strictly increasing with its only zero at 1/2.
    const result = distanceStations({
      ...line,
      knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 2, value: 4 }],
      spline: { xs: [0, 2], ys: [0, 4], curvatures: [2, 2] },
    }, 0.75, 0, [0, 2]);
    assert.ok(result.success);
    assert.equal(result.value.length, 3);
    const s = result.value[1]!;
    assert.equal(result.value[0], 0);
    assert.equal(result.value[2], 2);
    assert.ok(Math.abs(s - 0.5) < 1e-12);
    assert.ok(Math.abs(Math.hypot(s - 0.75, s * s) - Math.SQRT1_2 / 2) < 1e-12);
  });

  test("adds the foot of the perpendicular to the domain ends", () => {
    // The nearest point of y = s to (2, 0) is (1, 1).
    assert.deepEqual(distanceStations(line, 2, 0, [0, 2]), {
      success: true,
      value: [0, 1, 2],
    });
  });

  test("returns a degenerate domain's only station", () => {
    assert.deepEqual(distanceStations(line, 2, 0, [1.5, 1.5]), {
      success: true,
      value: [1.5],
    });
  });

  test("refuses a foreign domain and an angle parameter", () => {
    assert.equal(
      readMissingGeometryRefusal(distanceStations(line, 2, 0, [-1, 1])),
      "source graph distance needs a target and closed domain within its source knots",
    );
    const angled = distanceStations(
      { ...line, parameter: { type: "angle", bottom: 0, top: 2 } },
      2,
      0,
      [0, 2],
    );
    assert.equal(angled.success, false);
  });

  test("locates subdomain spans in O(log N) instead of scanning all N spans and knots (NM17)", () => {
    const measureReads = (n: number): number => {
      let reads: number = 0;
      const xsRaw: number[] = Array.from({ length: n + 1 }, (_: unknown, i: number) => i);
      const ys: number[] = xsRaw.slice();
      const curvatures: number[] = new Array<number>(n + 1).fill(0);
      const knotsRaw = xsRaw.map((s) => ({ site: `s${s}`, station: s, value: s }));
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
      const res = distanceStations(big, mid + 1, mid, [mid, mid + 1]);
      assert.ok(res.success);
      assert.deepEqual(res.value, [mid, mid + 0.5, mid + 1]);
      return reads;
    };
    const r200: number = measureReads(200);
    const r400: number = measureReads(400);
    assert.ok(r400 <= 80, `expected <= 80 reads for 1-span subdomain on N=400, got ${r400} (N=200: ${r200})`);
  });
});
