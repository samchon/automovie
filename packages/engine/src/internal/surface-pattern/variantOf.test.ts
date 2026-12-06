import type { IAutoMovieSurfacePattern } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { variantOf } from "./variantOf";

void test("draws a deterministic variant inside [0, variants)", (): void => {
  const pattern = { seed: 7, variants: 4 } as IAutoMovieSurfacePattern;
  const drawn: number[] = ["a/1", "a/2", "b/1", "b/2", "c/9"].map((id: string): number => variantOf(pattern, id));
  for (const variant of drawn) assert.ok(Number.isInteger(variant) && variant >= 0 && variant < 4);
  assert.deepEqual(["a/1", "a/2", "b/1", "b/2", "c/9"].map((id: string): number => variantOf(pattern, id)), drawn);
});

void test("draws only variant 0 for a single variant", (): void => {
  assert.equal(variantOf({ seed: 3, variants: 1 } as IAutoMovieSurfacePattern, "x"), 0);
});
