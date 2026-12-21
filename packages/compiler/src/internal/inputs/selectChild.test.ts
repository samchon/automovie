import assert from "node:assert/strict";
import { test } from "vitest";

import { selectChild } from "./selectChild";

test("a performer edit verifies all named paths in at most two passes per request", () => {
  let visits = 0;
  const ids = Array.from({ length: 32 }, (_, i) => "actor" + i);
  const rows = ids.map((id) => ({ get id() { ++visits; return id; } }));
  const select = selectChild;
  const request = {};
  assert.equal(select(rows, 7, request), 7);
  assert.equal(visits, 0);
  for (const [index, id] of ids.entries())
    for (let edge = 0; edge < 4; ++edge)
      assert.equal(select(rows, { id }, request), index);
  assert.ok(visits <= 2 * ids.length, String(visits));
  assert.equal(select(rows, { id: "missing" }, request), undefined);
  const moved = [...rows].reverse();
  assert.equal(select(moved, { id: "actor0" }, request), 31);
  assert.equal(select(moved, { id: "actor31" }, request), 0);
  const duplicated = [...rows, rows[0]];
  for (let i = 0; i < 3; ++i) {
    assert.equal(select(duplicated, { id: "actor0" }, request), -1);
    assert.equal(select(duplicated, { id: "actor1" }, request), 1);
  }
});
