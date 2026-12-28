import assert from "node:assert/strict";
import { test } from "vitest";

import { fitRows } from "./fitRows";

const rows = [{ leader: 0, follower: 0 }, { leader: 2, follower: 4 }, { leader: 4, follower: -4 }];

test("rows that both joints can follow are kept as they are", (): void => {
  for (const [leader, follower] of [[null, null], [[0, 4], [-4, 4]], [[0, 4], [-9, 9]]] as const)
    assert.deepEqual(fitRows(rows, leader, follower), { rows, faults: [] });
});

test("a follower stands still where the rows end before its leader, and a leader's own end cuts them", (): void => {
  const long = fitRows(rows, [-1, 6], null);
  assert.deepEqual(long.rows, [{ leader: -1, follower: 0 }, ...rows, { leader: 6, follower: -4 }]);
  assert.deepEqual(long.faults, ["leader"]);
  assert.deepEqual(fitRows(rows, [0, 3], null).rows, [...rows.slice(0, 2), { leader: 3, follower: 0 }]);
});

test("a follower stands at its stop while the rows are past it", (): void => {
  const { rows: held, faults } = fitRows(rows, [0, 4], [-2, 2]);
  assert.deepEqual(held, [
    { leader: 0, follower: 0 }, { leader: 1, follower: 2 }, { leader: 2, follower: 2 },
    { leader: 2.5, follower: 2 }, { leader: 3.5, follower: -2 }, { leader: 4, follower: -2 },
  ]);
  assert.deepEqual(faults, ["follower"]);
});

test("coincident follower stops emit one crossing row and leader clipping uses logarithmic probes", (): void => {
  const zero = fitRows([{ leader: -1, follower: -1 }, { leader: 1, follower: 1 }], [-1, 1], [0, 0]);
  assert.deepEqual(zero.faults, ["follower"]);
  assert.deepEqual(zero.rows, [
    { leader: -1, follower: 0 },
    { leader: 0, follower: 0 },
    { leader: 1, follower: 0 },
  ]);
  // Positive control: distinct stops in decreasing crossing order stay strictly ascending in leader.
  const descending = fitRows([{ leader: 0, follower: 4 }, { leader: 4, follower: -4 }], [0, 4], [-2, 2]);
  assert.deepEqual(descending.rows, [
    { leader: 0, follower: 2 },
    { leader: 1, follower: 2 },
    { leader: 3, follower: -2 },
    { leader: 4, follower: -2 },
  ]);
  // Counted work guard: clipping a 256-row table to an interior slice probes O(log N) rows at boundaries.
  let reads: number = 0;
  const table = Array.from({ length: 256 }, (_, i) => ({
    get leader(): number {
      ++reads;
      return i;
    },
    follower: i,
  }));
  const clipped = fitRows(table, [120.5, 130.5], null);
  assert.equal(clipped.rows.length, 12);
  assert.ok(reads <= 60, `leader clipping read ${reads} leaders on a 256-row table`);
});
