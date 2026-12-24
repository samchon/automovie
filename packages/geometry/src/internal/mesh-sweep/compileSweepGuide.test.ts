import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { compileSweepGuide } from "./compileSweepGuide";
import type {
  IAutoMovieCompileSweepGuideOutput,
} from "../../geometry/sweep/IAutoMovieCompileSweepGuideOutput";

const constant: { at: number; value: number }[] = [
  { at: 0, value: 2 },
  { at: 1, value: 2 },
];

describe("compileSweepGuide", () => {
  test("wraps the angle into one turn from zero", () => {
    const turn: number = 2 * Math.PI;
    for (const [angle, wrapped] of [
      [0.5, 0.5],
      [-Math.PI / 2, (3 * Math.PI) / 2],
      [turn + 1, 1],
      [-3 * turn - 1, turn - 1],
    ] satisfies [number, number][]) {
      const out: IAutoMovieCompileSweepGuideOutput = compileSweepGuide(
        { angle, radii: constant },
        0,
      );
      assert.ok(out.angle >= 0 && out.angle < turn, `${angle}`);
      assert.ok(Math.abs(out.angle - wrapped) <= 1e-12, `${angle}`);
    }
  });

  test("compiles the radii into a profile over the spine", () => {
    const out: IAutoMovieCompileSweepGuideOutput = compileSweepGuide(
      { angle: 0, radii: constant },
      0,
    );
    assert.deepEqual([out.radius(0), out.radius(0.3), out.radius(1)], [2, 2, 2]);
  });

  test("names the guide in a refusal of its radii", () => {
    assert.throws(
      () =>
        compileSweepGuide(
          {
            angle: 0,
            radii: [
              { at: 0, value: 1 },
              { at: 0.5, value: 1 },
            ],
          },
          3,
        ),
      /^Error: sweep guide 3 must span the spine from at 0 to at 1$/,
    );
    assert.throws(
      () =>
        compileSweepGuide(
          {
            angle: 0,
            radii: [
              { at: 0, value: 1 },
              { at: 1, value: 0 },
            ],
          },
          1,
        ),
      /^Error: sweep guide 1 values must be positive$/,
    );
  });
});
