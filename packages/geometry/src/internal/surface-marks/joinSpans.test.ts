import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISpan } from "./ISpan";
import { joinSpans } from "./joinSpans";

describe("joinSpans Q21", (): void => {
  test("groups spans by cell instead of pairwise scanning all kept boxes while still merging close spans", (): void => {
    const measure = (count: number): { readonly reads: number; readonly kept: number } => {
      let reads: number = 0;
      const size: number = 0.1;
      const boxes = Array.from({ length: count }, (_, i) => {
        const base: number = i * 0.5; // 5 * size apart: never merges
        const least: readonly number[] = [base, 0, 0];
        const most: readonly number[] = [base + 0.05, 0.05, 0.05];
        const span: ISpan = {
          get least(): readonly number[] {
            ++reads;
            return least;
          },
          most,
        };
        return { span, size };
      });
      const kept = joinSpans(boxes);
      return { reads, kept: kept.length };
    };

    const small = measure(20);
    const large = measure(80);
    assert.equal(small.kept, 20);
    assert.equal(large.kept, 80);
    // Linear spatial bucketing: 4x boxes causes ~4x reads (not ~16x as in pairwise scan).
    assert.ok(
      large.reads <= small.reads * 5,
      `expected linear scaling across 20 (${small.reads}) vs 80 (${large.reads}) disjoint spans`,
    );

    // Positive control: two boxes within `size` on all 3 axes still merge into one expanded span.
    const merged = joinSpans([
      { span: { least: [0, 0, 0], most: [0.1, 0.1, 0.1] }, size: 0.1 },
      { span: { least: [0.09, -0.05, 0.05], most: [0.19, 0.05, 0.15] }, size: 0.1 },
      { span: { least: [0.25, 0, 0], most: [0.35, 0.1, 0.1] }, size: 0.1 },
    ]);
    assert.equal(merged.length, 2);
  });
});
