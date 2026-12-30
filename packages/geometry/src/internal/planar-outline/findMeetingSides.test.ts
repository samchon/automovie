import assert from "node:assert/strict";
import { test } from "vitest";

import { findMeetingSides } from "./findMeetingSides";

test("keeps the earliest input pair for diagnostics and stops at the first hit for booleans", () => {
  const sides = [8, -2].flatMap((x) => [
    { from: { x, y: 0 }, to: { x: x + 2, y: 2 } },
    { from: { x, y: 2 }, to: { x: x + 2, y: 0 } },
  ]);
  let visits = 0;
  function count(): boolean {
    ++visits;
    return true;
  }
  assert.deepEqual(findMeetingSides(sides, 0, count), [0, 1]);
  assert.equal(visits, 2);
  visits = 0;
  assert.deepEqual(findMeetingSides(sides, 0, count, "any"), [2, 3]);
  assert.equal(visits, 1);
});

test("prunes disjoint and sparse-overlap edge sweeps subquadratically across N and 2N edges", () => {
  for (const n of [32, 64] as const) {
    const disjoint = Array.from({ length: n }, (_, i) => ({
      from: { x: 3 * i, y: 0 },
      to: { x: 3 * i + 1, y: 1 },
    }));
    let disjointVisits: number = 0;
    assert.equal(findMeetingSides(disjoint, 0, () => { ++disjointVisits; return true; }, "any"), null);
    assert.equal(disjointVisits, 0);

    // Adjacent overlapping x-intervals with disjoint y-intervals plus one crossing pair at the end.
    const comb = Array.from({ length: n }, (_, i) => ({
      from: { x: 2 * i, y: 0 },
      to: { x: 2 * i + 1.5, y: 1 },
    }));
    comb.push({ from: { x: 2 * (n - 1), y: 1 }, to: { x: 2 * (n - 1) + 1.5, y: 0 } });
    let combVisits: number = 0;
    const hit = findMeetingSides(comb, 0, () => { ++combVisits; return true; }, "any");
    assert.deepEqual(hit, [n - 1, n]);
    assert.ok(combVisits <= 2 * n, `n=${n}: combVisits=${combVisits} vs brute ${(n * (n + 1)) / 2}`);
    assert.ok(2 * n < (n * (n + 1)) / 2);
  }
});
