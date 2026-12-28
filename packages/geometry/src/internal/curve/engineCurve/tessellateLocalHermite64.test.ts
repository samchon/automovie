import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieLocalHermiteStream64,
} from "@automovie/interface";

import { tessellateLocalHermite64 } from "./tessellateLocalHermite64";

describe("tessellateLocalHermite64", () => {
  test("hoists station widths and flattens cell grids instead of re-differentiating per vertex (NM14)", () => {
    const curved = (y: number, bump: number): AutoMovieCubicBezierControls3 => [
      [bump, y, 0],
      [3 + bump, y, 1],
      [-3 + bump, y, 2],
      [bump, y, 3],
    ];
    const makePath = (y: number, bump: number): IAutoMovieCubicBezierCurve64 => ({
      type: "cubicBezier",
      name: `p-${y}`,
      closed: false,
      unit: "mm",
      phaseUnit: "normalized",
      phaseIntervals: [1],
      spans: [curved(y, bump)],
    });
    let stationReads: number = 0;
    const stations = new Proxy([0, 1.5, 3], {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) stationReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    const input: IAutoMovieLocalHermiteStream64.IInput = {
      name: "sheet",
      topologyDomain: "sheet-domain",
      stations,
      paths: [makePath(0, 0), makePath(1.5, 3), makePath(3, 0)],
      toleranceMm: 0.25,
      maxCellsPerInterval: 256,
      maxVerticesPerChunk: 512,
      stationInterpolation: "quadratic",
    };
    const stream = tessellateLocalHermite64(input);
    let next = stream.next();
    let totalTriangles: number = 0;
    while (!next.done) {
      totalTriangles += next.value.counts.triangles;
      for (let i: number = 0; i < next.value.normals.length; i += 3) {
        const len: number = Math.hypot(
          next.value.normals[i]!,
          next.value.normals[i + 1]!,
          next.value.normals[i + 2]!,
        );
        assert.ok(Math.abs(len - 1) <= 1e-12, `normal length ${len}`);
      }
      next = stream.next();
    }
    assert.ok(totalTriangles >= 32, `expected >= 32 triangles, got ${totalTriangles}`);
    assert.ok(next.value.vertices >= 25);
    assert.ok(
      stationReads <= 16,
      `expected <= 16 station reads (hoisted per interval, not per vertex), got ${stationReads}`,
    );
  });
});
