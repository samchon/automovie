import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import { evaluateProceduralPattern } from "./evaluateProceduralPattern";

test("products skip trailing factors and share repeated profile reads at one point", () => {
  let reads: number = 0;
  const input: IAutoMovieProceduralPattern = {
    type: "constant", get value(): number { ++reads; return 1; },
  };
  const profile: IAutoMovieProceduralPattern = { type: "sine", of: input };
  const squared: IAutoMovieProceduralPattern = { type: "product", of: [profile, profile] };
  assert.equal(evaluateProceduralPattern({
    type: "product", of: [{ type: "constant", value: 0 }, squared],
  }, 1, [0, 0, 0]), 0);
  assert.equal(reads, 0);
  for (const n of [8, 16]) {
    reads = 0;
    for (let i: number = 0; i < n; ++i)
      assert.ok(evaluateProceduralPattern(squared, 1, [i, 0, 0]) > 0);
    assert.equal(reads, n);
  }
});
