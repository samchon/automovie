import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweepSectionPolygon, IAutoMovieVector2 } from "@automovie/interface";

import { prepareKnotValues } from "./prepareKnotValues";
import { prepareSweepLoop } from "./prepareSweepLoop";

function polygonPoints(corners: number, radius: number, shift: number): IAutoMovieVector2[] {
  return Array.from({ length: corners }, (_, j): IAutoMovieVector2 => {
    const angle: number = (2 * Math.PI * j) / corners;
    return {
      x: radius * Math.cos(angle) + shift,
      y: radius * Math.sin(angle) - shift * 0.5,
    };
  });
}

describe("prepareSweepLoop", () => {
  for (const smooth of [false, true])
    test(`shares one knot span lookup across all columns (smooth=${smooth})`, () => {
      const stationCount: number = 32;
      const columnCount: number = 64;
      const rawKnots: number[] = Array.from(
        { length: stationCount },
        (_, k) => k / (stationCount - 1),
      );
      const rings: IAutoMovieVector2[][] = rawKnots.map((at, k) =>
        polygonPoints(columnCount, 1 + 0.3 * Math.sin(Math.PI * at), 0.1 * (k % 5)),
      );
      const sections: IAutoMovieSweepSectionPolygon[] = rings.map((points) => ({
        type: "polygon",
        points,
      }));
      let knotReads: number = 0;
      const knots: readonly number[] = new Proxy(rawKnots, {
        get: (target, key) => {
          if (typeof key === "string" && key !== "length") ++knotReads;
          return Reflect.get(target, key, target) as unknown;
        },
      });
      const loop = prepareSweepLoop({
        sections,
        knots,
        smooth,
        columns: undefined,
        deviation: 1e-4,
      });
      const refX = Array.from({ length: columnCount }, (_, j) =>
        prepareKnotValues(rawKnots, rings.map((r) => r[j]!.x), smooth),
      );
      const refY = Array.from({ length: columnCount }, (_, j) =>
        prepareKnotValues(rawKnots, rings.map((r) => r[j]!.y), smooth),
      );
      const queries: readonly number[] = [0, 0.05, 0.23, 0.41, 0.5, 0.67, 0.83, 0.94, 0.99, 1];
      for (const at of queries) {
        const points: IAutoMovieVector2[] = loop(at);
        assert.equal(points.length, columnCount);
        for (let j: number = 0; j < columnCount; ++j) {
          assert.ok(
            Math.abs(points[j]!.x - refX[j]!(at)) <= 1e-12 &&
              Math.abs(points[j]!.y - refY[j]!(at)) <= 1e-12,
            `mismatch at at=${at} col=${j}`,
          );
        }
      }
      assert.ok(
        knotReads <= 300,
        `expected <= 300 shared knot reads for smooth=${smooth}, got ${knotReads}`,
      );
    });
});
