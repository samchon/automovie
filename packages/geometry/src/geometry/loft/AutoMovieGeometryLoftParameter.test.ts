import { AutoMovieGeometryLoftParameter } from "./AutoMovieGeometryLoftParameter";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieVector2Tuple } from "@automovie/interface";
import type { IAutoMovieLoftParameter } from "./IAutoMovieLoftParameter";

describe("AutoMovieGeometryLoftParameter.phases", () => {
  test("keeps quarter-turn phases across cyclic starts and both sides of the seam", () => {
    const rules: IAutoMovieLoftParameter.Rule[] = ["arclength", "sagittal", "polar"];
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
});
