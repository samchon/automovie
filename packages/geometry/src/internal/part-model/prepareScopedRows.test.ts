import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareScopedRows } from "./prepareScopedRows";

test("a row of a child is placed when its name is asked for, once", () => {
  const rows = new Map<string, { link: string }>(Array.from({ length: 16 }, (_, i) => [`port${i}`, { link: "root" }]));
  let placed = 0;
  const scoped = prepareScopedRows(rows, ({ link }) => {
    ++placed;
    return { link: `arm:${link}` };
  });
  assert.equal(placed, 0);
  const first = scoped.get("port3");
  assert.deepEqual(first, { link: "arm:root" });
  assert.equal(scoped.get("port3"), first);
  assert.equal(scoped.get("missing"), undefined);
  assert.equal(placed, 1);
  assert.deepEqual(rows.get("port3"), { link: "root" });
});
