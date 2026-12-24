import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISelection } from "./ISelection";
import type { ISelector } from "./ISelector";
import { selectChild } from "./selectChild";

test("all rows of a list are found by id in at most two passes over it", (): void => {
  let visits: number = 0;
  const ids: readonly string[] = Array.from({ length: 32 }, (_, i) => `row${i}`);
  const rows: readonly ISelector[] = ids.map((id) => ({
    get id(): string {
      ++visits;
      return id;
    },
  }));
  const request: ISelection = {};
  assert.equal(selectChild(rows, 7, request), 7);
  assert.equal(visits, 0);
  for (const [index, id] of ids.entries())
    for (let edge: number = 0; edge < 4; ++edge) assert.equal(selectChild(rows, { id }, request), index);
  assert.ok(visits <= 2 * ids.length, String(visits));
  assert.equal(selectChild(rows, { id: "missing" }, request), undefined);
  const moved: readonly ISelector[] = [...rows].reverse();
  assert.equal(selectChild(moved, { id: "row0" }, request), 31);
  assert.equal(selectChild(moved, { id: "row31" }, request), 0);
  const repeated: readonly ISelector[] = [...rows, rows[0]!];
  for (let i: number = 0; i < 3; ++i) {
    assert.equal(selectChild(repeated, { id: "row0" }, request), -1);
    assert.equal(selectChild(repeated, { id: "row1" }, request), 1);
  }
});
