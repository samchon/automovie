import assert from "node:assert/strict";
import { test } from "vitest";

import { cordMarks } from "./cordMarks";

/** The rule read mark by mark: a place stays when it is far from each one that did. */
function scan(holds: readonly number[], length: number, closed: boolean, same: number): readonly number[] {
  const marks: number[] = [];
  for (const mark of [0, ...holds, ...(closed ? [] : [length])].sort((a, b) => a - b))
    if (marks.every((other) => Math.abs(other - mark) > same) && !(closed && length - mark <= same)) marks.push(mark);
  return marks;
}

test("holds within the tolerance are one mark, and one before the seam of a ring is its start", (): void => {
  assert.deepEqual(cordMarks([3, 1, 1.05, 0.05], 4, false, 0.1), [0, 1, 3, 4]);
  // Each is near the one before, but the third is far from the one that stayed.
  assert.deepEqual(cordMarks([1, 1.08, 1.16], 4, false, 0.1), [0, 1, 1.16, 4]);
  assert.deepEqual(cordMarks([3.95, 2], 4, true, 0.1), [0, 2]);
  // Near the end of an open cord the hold stays and the end does not.
  assert.deepEqual(cordMarks([3.95, 2], 4, false, 0.1), [0, 2, 3.95]);
});

test("each hold is compared with the last mark alone, with the marks of a full comparison", (): void => {
  for (const count of [64, 128])
    for (const closed of [false, true]) {
      const length: number = 1;
      const same: number = 1e-3;
      const ways: readonly number[] = Array.from({ length: count }, (_, i) =>
        i % 4 === 0 && i > 0 ? (i - 1) / count + same / 2 : i / count);
      const expected: readonly number[] = scan(ways, length, closed, same);
      // A number that counts each time the arithmetic reads it.
      let reads: number = 0;
      const counted: readonly number[] = ways.map((way) =>
        ({ valueOf: (): number => { ++reads; return way; } }) as unknown as number);
      const bound: number = 6 * (count + 2);
      scan(counted, length, closed, same);
      assert.ok(reads > bound, "the bound must refuse a comparison with every mark");
      reads = 0;
      const marks: readonly number[] = cordMarks(counted, length, closed, same);
      assert.ok(reads <= bound, `${reads} reads of ${count} holds`);
      assert.equal(marks.length, expected.length);
      marks.forEach((mark, i) => assert.ok(Object.is(Number(mark), expected[i])));
    }
});
