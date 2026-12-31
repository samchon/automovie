import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { scalePieces } from "./scalePieces";
import { shiftPieces } from "./shiftPieces";
import { spanPieces } from "./spanPieces";
import { sumPieces } from "./sumPieces";
import { writeLag } from "./writeLag";

test.each([16, 32])("a zero lag spans %i knots once without cancelling its cuts", (count) => {
  const times = Float64Array.from({ length: count }, (_, index) => index);
  const coefficients = Float64Array.from({ length: 4 * (count - 1) }, (_, i) =>
    i % 4 === 0 ? i / 4 : i % 4 === 1 ? -0 : i % 4 === 2 ? 1 : -1);
  for (const repeat of [false, true]) {
    const source: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times, coefficients,
      ...(repeat && { repeats: { count: 2, rise: Float64Array.of(count) } }),
    };
    const begin = 0.25;
    const end = (count - 1) * (repeat ? 2 : 1) - 0.25;
    for (const delay of [0, -0, 0.5, 0]) {
      let reads = 0;
      const result = writeLag({
        ...source, get coefficients() { ++reads; return coefficients; },
      }, delay, begin, end);
      const expected = sumPieces([
        spanPieces(shiftPieces(source, delay), begin, end),
        scalePieces(spanPieces(source, begin, end), -1),
      ], [begin, end]);
      assert.deepEqual(result, expected);
      assert.equal(reads, delay === 0 ? 1 : 2);
    }
  }
});
