import { AutoMovieGeometryLoftParameter } from "./AutoMovieGeometryLoftParameter";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieVector2Tuple } from "@automovie/interface";
import type { IAutoMovieLoftParameter } from "./IAutoMovieLoftParameter";

describe("AutoMovieGeometryLoftParameter.phases", () => {
  test("keeps quarter-turn phases across cyclic starts and both sides of the seam", () => {
    const rules: IAutoMovieLoftParameter.Rule[] = ["arclength", "halves", "polar"];
    for (const rule of rules)
      for (const [scale, sign] of [0.001, 1, 1000].flatMap((scale: number) =>
        [-1, 0, 1].map((sign: number) => [scale, sign] as const),
      )) {
        const diamond: AutoMovieVector2Tuple[] = [
          [scale, sign * scale * Number.EPSILON / 16],
          [0, scale],
          [-scale, 0],
          [0, -scale],
        ];
        for (const start of [0, 1, 2, 3]) {
          const polygon: AutoMovieVector2Tuple[] = [...diamond.slice(start), ...diamond.slice(0, start)];
          const before: AutoMovieVector2Tuple[] = structuredClone(polygon);
          const phases: number[] = AutoMovieGeometryLoftParameter.phases(rule, polygon);
          assert.equal(phases.length, 4);
          phases.forEach((phase: number, index: number): void => {
            const delta: number = phase - ((start + index) % 4) * Math.PI / 2;
            assert.ok(Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) <= 1e-12,
              `${rule} at scale ${scale}, start ${start}, corner ${index}`);
          });
          assert.deepEqual(polygon, before);
        }
      }
  });

  test("handles non-star polygons and refuses degenerate polygons without two axis crossings", () => {
    const lShape: readonly AutoMovieVector2Tuple[] = [
      [3, -1],
      [3, 1],
      [0, 1],
      [0, 3],
      [-2, 3],
      [-2, -1],
    ];
    for (const rule of ["halves", "arclength"] as const) {
      const result: number[] = AutoMovieGeometryLoftParameter.phases(
        rule,
        lShape,
      );
      assert.equal(result.length, lShape.length);
      assert.ok(
        result.every(
          (p: number): boolean => Number.isFinite(p) && p >= 0 && p < 2 * Math.PI + 1e-12,
        ),
      );
    }

    const singlePoint: readonly AutoMovieVector2Tuple[] = [[5, 2]];
    assert.throws(
      (): number[] => AutoMovieGeometryLoftParameter.phases("halves", singlePoint),
      /crossing its axis plane/,
    );
    assert.throws(
      (): number[] => AutoMovieGeometryLoftParameter.phases("arclength", []),
      /crossing its axis plane/,
    );
  });
});

describe("AutoMovieGeometryLoftParameter.centroid", () => {
  test("computes area centroid across shapes and scales, vertex mean on zero-area, and NaN on empty", () => {
    for (const scale of [1e-3, 1, 1e3]) {
      const rect: readonly AutoMovieVector2Tuple[] = [
        [2 * scale, -1 * scale],
        [6 * scale, -1 * scale],
        [6 * scale, 5 * scale],
        [2 * scale, 5 * scale],
      ];
      const [rx, rz]: [number, number] =
        AutoMovieGeometryLoftParameter.centroid(rect);
      assert.ok(Math.abs(rx - 4 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(rz - 2 * scale) <= 1e-11 * scale);

      const tri: readonly AutoMovieVector2Tuple[] = [
        [0, 0],
        [3 * scale, 0],
        [0, 6 * scale],
      ];
      const [tx, tz]: [number, number] =
        AutoMovieGeometryLoftParameter.centroid(tri);
      assert.ok(Math.abs(tx - 1 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(tz - 2 * scale) <= 1e-11 * scale);

      const collinear: readonly AutoMovieVector2Tuple[] = [
        [0, 0],
        [1 * scale, 2 * scale],
        [5 * scale, 10 * scale],
      ];
      const [cx, cz]: [number, number] =
        AutoMovieGeometryLoftParameter.centroid(collinear);
      assert.ok(Math.abs(cx - 2 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(cz - 4 * scale) <= 1e-11 * scale);
    }

    const empty: [number, number] = AutoMovieGeometryLoftParameter.centroid([]);
    assert.ok(Number.isNaN(empty[0]) && Number.isNaN(empty[1]));
  });
});
