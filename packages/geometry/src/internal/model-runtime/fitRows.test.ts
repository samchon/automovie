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
