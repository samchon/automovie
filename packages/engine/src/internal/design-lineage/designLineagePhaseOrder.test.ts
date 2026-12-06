import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renovationLineage } from "../../../../../tooling/test-runner/src/support/engine/renovationLineage";

import { designLineagePhaseOrder } from "./designLineagePhaseOrder";

void test("orders phases topologically, breaking ties by code unit", (): void => {
  // strip and shore both wait only on survey; shore sorts first.
  assert.deepEqual(designLineagePhaseOrder(renovationLineage()), ["survey", "shore", "strip", "structure", "services", "finishes"]);
});

void test("refuses an invalid lineage", (): void => {
  const lineage = renovationLineage();
  lineage.phases[0] = { ...lineage.phases[0]!, requires: ["finishes"] };
  assert.throws(() => designLineagePhaseOrder(lineage), /design lineage "hall-renovation" is invalid at/);
});
