import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILine } from "./ILine";
import { clipInterval } from "./clipInterval";

// The boundary of z <= 0, walked along +X from the origin.
const LINE: ILine = { a: 0, b: 1, e: 0, x0: 0, z0: 0, dx: 1, dz: 0 };
const half = (a: number, b: number, e: number): ILine => ({ a, b, e, x0: 0, z0: 0, dx: 0, dz: 0 });

test("crossing half-planes cut each end, within an independently derived outward rounding bound", () => {
  const clipped = clipInterval(LINE, { lo: -5, hi: 5 }, [half(1, 0, 2), half(-1, 0, 1)]);
  assert.ok(clipped !== null);
  // Exact interval [-1, 2] must be contained, and the outward extension bounded by the coordinate rounding.
  assert.ok(clipped.lo <= -1 && clipped.hi >= 2, JSON.stringify(clipped));
  // Manifold's documented 1e-12 relative weld precision at the 7 m reach plus coordinate rounding.
  const bound: number = 1e-12 * 7 + 16 * Number.EPSILON * 7;
  assert.ok(-1 - clipped.lo <= bound, `lo extension ${-1 - clipped.lo} over ${bound}`);
  assert.ok(clipped.hi - 2 <= bound, `hi extension ${clipped.hi - 2} over ${bound}`);
});

test("a parallel half-plane keeps the interval or refuses all of it", () => {
  assert.deepEqual(clipInterval(LINE, { lo: -5, hi: 5 }, [half(0, 1, 3)]), { lo: -5, hi: 5 });
  assert.equal(clipInterval(LINE, { lo: -5, hi: 5 }, [half(0, 1, -1)]), null);
});

test("half-planes that leave nothing between them refuse the line", () => {
  assert.equal(clipInterval(LINE, { lo: -5, hi: 5 }, [half(1, 0, -2), half(-1, 0, -2)]), null);
});
