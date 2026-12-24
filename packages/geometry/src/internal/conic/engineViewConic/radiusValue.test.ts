import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "./create";
import { radiusValue } from "./radiusValue";
import { read } from "./read";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";

describe("radiusValue", () => {
  test("matches read(curve, phi)?.radial[0] bitwise across all quarters, G2 ends, wraps, and failed curves", (): void => {
    const ellipse: IAutoMovieViewConic.ICurve = create(
      [30, 20, 25, 18],
      [0.41, 0.42, 0.41, 0.42],
      curvatures(NUMBER, [30, 20, 25, 18], [0.41, 0.42, 0.41, 0.42]),
    );
    const mixedEnds: IAutoMovieViewConic.ICurve = create(
      [25, 15, 22, 19],
      [0.62, 0.31, 0.54, 0.38],
      curvatures(NUMBER, [25, 15, 22, 19], [0.62, 0.31, 0.54, 0.38]),
    );
    const failed: IAutoMovieViewConic.ICurve = { quarters: [], failure: "broken" };
    const phis: readonly number[] = [
      -2.7,
      -0.01,
      0,
      0.005,
      0.4,
      Math.PI / 2 - 0.005,
      Math.PI / 2,
      Math.PI / 2 + 0.005,
      2.1,
      Math.PI,
      4.2,
      (3 * Math.PI) / 2,
      2 * Math.PI - 0.005,
      2 * Math.PI + 0.37,
    ];
    for (const curve of [ellipse, mixedEnds, failed])
      for (const phi of phis) {
        const expected: number | null = read(curve, phi)?.radial[0] ?? null;
        const actual: number | null = radiusValue(curve, phi);
        assert.ok(
          Object.is(actual, expected),
          `phi=${phi}: ${actual} vs ${expected}`,
        );
      }
  });
});
