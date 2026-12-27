import assert from "node:assert/strict";
import { test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { findDeclared } from "./findDeclared";

test("cycle passes share authored names with or without the chosen group id", () => {
  for (const count of [32, 64]) {
    let reads = 0;
    const statements = Array.from({ length: count }, (_, index) => ({
      type: "instant" as const,
      get id() {
        ++reads;
        return "i" + index;
      },
    }));
    const other = { type: "instant" as const, id: "i1" };
    const find = findDeclared([{
      type: "cycle", id: "repeat", from: atMoment("start"), period: { least: 1 },
      until: { type: "passes", count },
      members: [{ phase: 0, statements: [{
        type: "choice", id: "which", at: atMoment("start"),
        groups: [{ id: "first", statements }, { id: "second", statements: [other] }],
      }] }],
    }]);
    assert.equal(reads, 0);
    for (let pass = 0; pass < count; ++pass) {
      assert.equal(find(["repeat", "which", "first", "i" + pass]), statements[pass]);
      assert.equal(find(["repeat", "which", "i" + pass]), statements[pass]);
      assert.equal(find(["repeat", "which", "second", "i1"]), other);
      assert.equal(find(["repeat", "which", "absent"]), null);
    }
    assert.equal(reads, count);
  }
});
