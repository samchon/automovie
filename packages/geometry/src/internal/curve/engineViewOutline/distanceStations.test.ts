import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { create } from "./create";
import { distanceStations } from "./distanceStations";
import { value } from "../engineViewOutlineRead/value";
import { readMissingGeometryRefusal } from "../../test/engine/geometry/readMissingGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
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

// The graph s = 1 - cos x, y = x / 2 for x in [0, pi].
const angled: IAutoMovieViewOutline.IOutline = {
  ...line,
  knots: [
    { site: "a", station: 0, value: 0 },
    { site: "b", station: 2, value: Math.PI / 2 },
  ],
  parameter: { type: "angle", bottom: 0, top: 2 },
  spline: { xs: [0, Math.PI], ys: [0, Math.PI / 2], curvatures: [0, 0] },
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

  test("refuses a foreign domain", () => {
    assert.equal(
      readMissingGeometryRefusal(distanceStations(line, 2, 0, [-1, 1])),
      "source graph distance needs a target and closed domain within its source knots",
    );
  });

  test("finds a foot on an outline over an angle", () => {
    // With s = 1 - cos x and y = x / 2, the tangent at x = pi / 3 is (sqrt(3), 1) / 2 and the
    // graph passes through (1 / 2, pi / 6). A point on its normal has its foot there.
    const depth = 0.1;
    const targetStation = 0.5 - depth / 2;
    const targetValue = Math.PI / 6 + (depth * Math.sqrt(3)) / 2;
    const result = distanceStations(angled, targetStation, targetValue, [0, 2]);
    assert.ok(result.success);
    // The station's rate over the span is at most pi, and a root is known to a millionth of it.
    const foot = result.value.find((s: number) => Math.abs(s - 0.5) <= Math.PI * 1e-6);
    assert.ok(foot !== undefined);
    const distance = Math.hypot(foot - targetStation, Math.acos(1 - foot) / 2 - targetValue);
    assert.ok(Math.abs(distance - depth) <= 1e-9);
  });

  test("finds a point on a level outline over an angle", () => {
    // The value never changes, so the stations alone decide.
    const result = distanceStations({
      ...angled,
      knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 2, value: 0 }],
      spline: { xs: [0, Math.PI], ys: [0, 0], curvatures: [0, 0] },
    }, 0.5, 0, [0, 2]);
    assert.ok(result.success);
    assert.ok(result.value.some((s: number) => Math.abs(s - 0.5) <= Math.PI * 1e-6));
  });

  test("lists a station as near as a dense scan's over an angle", () => {
    const knots = [[0, 0], [1, 1.5], [3, 1], [4, 0]].map(([station, height], i: number) => ({
      site: `k${i}`, station: station!, value: height!,
    }));
    const jet = { first: 2, second: null };
    const domain: [number, number] = [0.4, 3.7];
    for (const authored of [
      knots,
      knots.map((knot, i: number) => (i === 1 ? { ...knot, jet } : knot)),
    ]) {
      const outline = requireGeometryValue(create({ knots: authored }, { bottom: 0, top: 4 }));
      for (const [station, height] of [[1, 3], [2.2, 0.2], [3.9, 1.4], [-5, -2]] as const) {
        const distance = (s: number): number =>
          Math.hypot(s - station, requireGeometryValue(value(outline, s)) - height);
        const listed = requireGeometryValue(distanceStations(outline, station, height, domain));
        let scanned = Infinity;
        for (let i = 0; i <= 4000; i++)
          scanned = Math.min(
            scanned,
            distance(Math.min(domain[1], domain[0] + ((domain[1] - domain[0]) * i) / 4000)),
          );
        assert.ok(Math.min(...listed.map(distance)) <= scanned + 1e-9);
      }
    }
  });

  test("returns the ends of a domain whose stations share one angle", () => {
    // Neighbouring numbers lie twice as far apart above one, so many pairs of stations share an angle.
    for (let i = 0; i < 64; i++) {
      const domain: [number, number] = [0.9 + i * 2 ** -53, 0.9 + (i + 1) * 2 ** -53];
      assert.deepEqual(distanceStations(angled, 0.5, 3, domain), {
        success: true,
        value: domain,
      });
    }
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
