import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renovationLineage } from "../../../../../tooling/test-runner/src/support/engine/renovationLineage";

import { reachedPhases } from "./reachedPhases";

void test("returns the phase and every transitive prerequisite", (): void => {
  assert.deepEqual([...reachedPhases(renovationLineage(), "structure")].sort(), ["shore", "strip", "structure", "survey"]);
  assert.deepEqual([...reachedPhases(renovationLineage(), "survey")], ["survey"]);
});

void test("refuses an undeclared phase", (): void => {
  assert.throws(() => reachedPhases(renovationLineage(), "roof"), /has no construction phase "roof"/);
});
