import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGenerateSupportCurve64 } from "@automovie/interface";

import { boundSupportRadius } from "./boundSupportRadius";

describe("boundSupportRadius", () => {
  test("terminates and rejects overflowing harmonic curvature bounds (WR-E1)", () => {
    const harmonics: IAutoMovieGenerateSupportCurve64.IHarmonic[] = Array.from(
      { length: 1001 },
      (_: unknown, n: number) => ({
        cosine: n === 0 ? 1e304 : n === 1000 ? 1e297 : 0,
        sine: 0,
      }),
    );
    assert.throws(
      () => boundSupportRadius(harmonics),
      /qualifications must remain finite/,
    );
  });

  test("bounds multi-harmonic curvature without re-reading harmonics per subdivision cell (NM16)", () => {
    let harmonicReads: number = 0;
    const count: number = 40;
    const harmonics: IAutoMovieGenerateSupportCurve64.IHarmonic[] = Array.from(
      { length: count },
      (_: unknown, n: number) => {
        const cosine: number =
          n === 0 ? 100 : n >= 2 ? 0.002 / (n * n) : 0;
        const sine: number = n >= 2 ? -0.001 / (n * n) : 0;
        return {
          get cosine(): number {
            harmonicReads += 1;
            return cosine;
          },
          get sine(): number {
            harmonicReads += 1;
            return sine;
          },
        };
      },
    );
    const lower: number = boundSupportRadius(harmonics);
    // Sum over n=2..39 of (n^2 - 1) * sqrt(0.002^2 + 0.001^2) / n^2 < 38 * 0.00224 < 0.09.
    assert.ok(lower > 99 && lower <= 100, `unexpected lower bound ${lower}`);
    // Pre-reading harmonics once during setup avoids reading them in every cell (16+ cells * 76 reads).
    assert.ok(
      harmonicReads <= 2 * count + 2,
      `expected <= ${2 * count + 2} harmonic property reads, got ${harmonicReads}`,
    );
  });
});
