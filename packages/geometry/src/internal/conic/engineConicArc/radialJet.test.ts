import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { locate } from "./locate";
import { radialJet } from "./radialJet";
import type { IAutoMovieConicArc } from "../../../geometry/curve/IAutoMovieConicArc";
import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";

describe("radialJet", () => {
  test("matches locate(a, b, r, phi).radial bitwise across quarter angles, shoulders, and out-of-range inputs", (): void => {
    const cases: readonly [number, number, number][] = [
      [3, 2, Math.SQRT2 - 1],
      [12, 30, 0.25],
      [40, 15, 0.72],
      [5, 5, 0.5],
    ];
    const angles: readonly number[] = [
      -0.1,
      0,
      1e-7,
      0.15,
      Math.PI / 6,
      Math.PI / 4,
      1.1,
      Math.PI / 2 - 1e-7,
      Math.PI / 2,
      Math.PI / 2 + 0.1,
    ];
    for (const [a, b, r] of cases)
      for (const phi of angles) {
        const expected: IAutoMovieConicArc.IRay | null = locate(a, b, r, phi);
        const actual: IAutoMoviePolarSector.Jet | null = radialJet(a, b, r, phi);
        if (expected === null) {
          assert.equal(actual, null);
          continue;
        }
        assert.ok(actual !== null);
        for (let k: number = 0; k < 3; ++k)
          assert.ok(
            Object.is(actual[k], expected.radial[k]),
            `${a},${b},${r}@${phi}[${k}]: ${actual[k]} vs ${expected.radial[k]}`,
          );
      }
  });
});
