import { AutoMovieGeometryLoftParameter } from "./AutoMovieGeometryLoftParameter";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieVector2Tuple } from "@automovie/interface";
import type { IAutoMovieLoftParameter } from "./IAutoMovieLoftParameter";

describe("AutoMovieGeometryLoftParameter.phases", () => {
  test("keeps quarter-turn phases across cyclic starts and both sides of the seam", () => {
    const rules: IAutoMovieLoftParameter.Rule[] = ["arclength", "halves", "polar"];
    for (const rule of rules)
      for (const sign of [-1, 0, 1]) {
        const diamond: AutoMovieVector2Tuple[] = [
          [1, sign * Number.EPSILON / 16],
          [0, 1],
          [-1, 0],
          [0, -1],
        ];
        for (const start of [0, 1, 2, 3]) {
          const polygon: AutoMovieVector2Tuple[] = [...diamond.slice(start), ...diamond.slice(0, start)];
          const before: AutoMovieVector2Tuple[] = structuredClone(polygon);
          const phases: number[] = AutoMovieGeometryLoftParameter.phases(rule, polygon);
          assert.equal(phases.length, 4);
          phases.forEach((phase: number, index: number): void => {
            const delta: number = phase - ((start + index) % 4) * Math.PI / 2;
            assert.ok(Math.abs(delta - 2 * Math.PI * Math.round(delta / (2 * Math.PI))) <= 1e-12,
              `${rule} on side ${sign}, start ${start}, corner ${index}`);
          });
          assert.deepEqual(polygon, before);
        }
      }
  });

  test("maps an L by its outline's length from the front crossing of its centroid's level", () => {
    const lShape: readonly AutoMovieVector2Tuple[] = [
      [3, -1],
      [3, 1],
      [0, 1],
      [0, 3],
      [-2, 3],
      [-2, -1],
    ];
    // Areas 10 at z = 0 and 4 at z = 2 put the centroid at z = 4/7. That level meets the outline 11/7 up
    // the first side, in front, and 17/7 down the fifth, behind. In sevenths of a unit from the front
    // crossing the corners stand at 115, 3, 24, 38, 52 and 80, the back crossing at 69, the end at 126.
    const lengths: readonly number[] = [115, 3, 24, 38, 52, 80];
    for (const [rule, expected] of [
      ["arclength", (length: number): number => (2 * Math.PI * length) / 126],
      ["halves", (length: number): number => Math.PI * (length <= 69 ? length / 69 : 1 + (length - 69) / 57)],
    ] as const) {
      const result: number[] = AutoMovieGeometryLoftParameter.phases(rule, lShape);
      assert.equal(result.length, 6);
      result.forEach((phase: number, corner: number): void =>
        assert.ok(Math.abs(phase - expected(lengths[corner]!)) < 1e-14, `${rule} corner ${corner}: ${phase}`),
      );
    }
  });

  test("refuses polygons without two crossings of their level", () => {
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
  test("computes area centroid across shapes and scales, and the vertex mean on zero area", () => {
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
  });
});
