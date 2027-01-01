import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILine } from "./ILine";
import { clipInterval } from "./clipInterval";

// The boundary of z <= 0, walked along +X from the origin.
const LINE: ILine = { a: 0, b: 1, e: 0, x0: 0, z0: 0, dx: 1, dz: 0 };
const half = (a: number, b: number, e: number): ILine => ({ a, b, e, x0: 0, z0: 0, dx: 0, dz: 0 });

test("crossing half-planes cut each end at the exact independently derived binary64 endpoints", () => {
  const clipped = clipInterval(LINE, { lo: -5, hi: 5 }, [half(1, 0, 2), half(-1, 0, 1)]);
  // Reach = max(|-5|, |5|) = 5. The two documented weld allowances are 1e-12 * (1 + 5)
  // on the lower side and 1e-12 * (2 + 5) on the upper side, each added in binary64.
  const expectedLo: number = -(1 + 1e-12 * (1 + 5));
  const expectedHi: number = 2 + 1e-12 * (2 + 5);
  assert.deepEqual(clipped, { lo: expectedLo, hi: expectedHi });
  // Missing slack, exchanged slack and zero expansion all differ from the derived endpoints.
  assert.notEqual(clipped!.lo, -1);
  assert.notEqual(clipped!.hi, 2);
  assert.notEqual(clipped!.lo, -(1 + 1e-12 * (2 + 5)));
  assert.notEqual(clipped!.hi, 2 + 1e-12 * (1 + 5));
  assert.ok(clipped!.lo < -1 && clipped!.hi > 2);
});

test("a parallel half-plane keeps the interval or refuses all of it", () => {
  assert.deepEqual(clipInterval(LINE, { lo: -5, hi: 5 }, [half(0, 1, 3)]), { lo: -5, hi: 5 });
  assert.equal(clipInterval(LINE, { lo: -5, hi: 5 }, [half(0, 1, -1)]), null);
});

test("half-planes that leave nothing between them refuse the line", () => {
  assert.equal(clipInterval(LINE, { lo: -5, hi: 5 }, [half(1, 0, -2), half(-1, 0, -2)]), null);
});
