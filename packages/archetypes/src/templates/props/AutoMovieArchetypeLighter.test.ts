import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeLighter } from "./AutoMovieArchetypeLighter";

test("declares both lighter models grounded on the origin", () => {
  for (const model of ["J26", "J25"] as const) {
    const part = AutoMovieArchetypeLighter.part({ model });
    assert.equal(part.type, "assembly");
    assert.equal(part.base, "rig");
    assert.ok(part.uses.body && part.joins.rest && part.ports?.base);
  }
});
