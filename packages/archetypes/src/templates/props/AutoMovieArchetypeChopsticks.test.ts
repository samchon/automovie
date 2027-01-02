import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeChopsticks } from "./AutoMovieArchetypeChopsticks";

test("declares a pair of chopsticks with pinch hinge, control and index site", () => {
  const part = AutoMovieArchetypeChopsticks.part();
  assert.equal(part.type, "assembly");
  assert.equal(part.base, "rig");
  assert.deepEqual(part.totalKg, { operator: "*", left: 1, right: AutoMovieArchetypeChopsticks.REFERENCE.mass });
  assert.ok(part.uses.lower && part.uses.closed && part.uses.open && part.uses.upper);
  assert.equal(part.joins.pinch?.type, "hinge");
  assert.ok(part.controls?.pinch);
  assert.ok(part.sites?.grip && part.sites.tips && part.sites.index);
});

test("declares a single chopstick without pinch hinge or upper stick", () => {
  const single = AutoMovieArchetypeChopsticks.part({ kind: "single" });
  assert.ok(single.uses.lower);
  assert.equal(single.uses.upper, undefined);
  assert.equal(single.joins.pinch, undefined);
  assert.equal(single.controls?.pinch, undefined);
  assert.ok(single.sites?.grip && single.sites.tips);
  assert.equal(single.sites?.index, undefined);
});
