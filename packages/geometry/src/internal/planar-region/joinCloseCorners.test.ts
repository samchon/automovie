import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { joinCloseCorners } from "./joinCloseCorners";

describe("joinCloseCorners Q7", (): void => {
  test("welds and inserts close corners in sub-quadratic time while keeping exact corner sharing and edge insertion", (): void => {
    const measure = (count: number): number => {
      let reads: number = 0;
      const ring: IAutoMovieVector2[] = Array.from({ length: count }, (_, i) => {
        const angle: number = (2 * Math.PI * i) / count;
        const x: number = 10 * Math.cos(angle);
        const y: number = 10 * Math.sin(angle);
        return {
          get x(): number {
            ++reads;
            return x;
          },
          y,
        };
      });
      const out = joinCloseCorners([ring]);
      assert.equal(out[0]!.length, count);
      return reads;
    };

    const reads40: number = measure(40);
    const reads120: number = measure(120);
    // 3x corners on a ring: spatial welding + x-sorted insertion scales <= 4.5x, not ~9x.
    assert.ok(
      reads120 <= reads40 * 4.5,
      `expected sub-quadratic x reads across 40 (${reads40}) vs 120 (${reads120}) corners`,
    );

    // Positive control: close corner welds to earlier corner object, and midpoint corner inserts into opposite edge.
    const a: IAutoMovieVector2 = { x: 0, y: 0 };
    const b: IAutoMovieVector2 = { x: 4, y: 0 };
    const c: IAutoMovieVector2 = { x: 4, y: 4 };
    const d: IAutoMovieVector2 = { x: 0, y: 4 };
    const mid: IAutoMovieVector2 = { x: 2, y: 0 };
    const closeToB: IAutoMovieVector2 = { x: 4 + 1e-13, y: 0 };
    const [r0, r1] = joinCloseCorners([
      [a, b, c, d],
      [mid, closeToB, { x: 3, y: -1 }],
    ]);
    assert.equal(r1![1], b, "close corner must weld to earlier corner reference");
    assert.ok(r0!.includes(mid), "corner on edge must be inserted into edge");
    assert.equal(r0!.indexOf(mid), 1);
  });
});
