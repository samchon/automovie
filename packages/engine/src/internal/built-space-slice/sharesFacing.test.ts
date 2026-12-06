import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ILine } from "./ILine";
import { sharesFacing } from "./sharesFacing";

const LINE: ILine = { a: 0, b: 1, e: 0, x0: 0, z0: 0, dx: 1, dz: 0 };
const half = (a: number, b: number, e: number): ILine => ({ a, b, e, x0: 0, z0: 0, dx: 0, dz: 0 });
const PART = { lo: 0, hi: 1 };

test("a same-facing plane through both ends of the part shares it", () => {
  assert.equal(sharesFacing(LINE, PART, [half(0, 1, 0)]), true);
  assert.equal(sharesFacing(LINE, PART, [half(0, 1, 1e-10)]), true);
});

test("an opposed, offset or crossing plane does not", () => {
  assert.equal(sharesFacing(LINE, PART, [half(0, -1, 0)]), false);
  assert.equal(sharesFacing(LINE, PART, [half(0, 1, 0.1)]), false);
  // Through (0, 0) but 0.6 m off at (1, 0).
  assert.equal(sharesFacing(LINE, PART, [half(0.6, 0.8, 0)]), false);
  assert.equal(sharesFacing(LINE, PART, []), false);
});
