import assert from "node:assert/strict";
import { test } from "vitest";
import { renovationLineage } from "../test/engine/renovationLineage";

import { reachedPhases } from "./reachedPhases";

void test("returns the phase and every transitive prerequisite", (): void => {
  assert.deepEqual([...reachedPhases(renovationLineage(), "structure")].sort(), ["shore", "strip", "structure", "survey"]);
  assert.deepEqual([...reachedPhases(renovationLineage(), "survey")], ["survey"]);
});

void test("refuses an undeclared phase", (): void => {
  assert.throws(() => reachedPhases(renovationLineage(), "roof"), /has no construction phase "roof"/);
});
