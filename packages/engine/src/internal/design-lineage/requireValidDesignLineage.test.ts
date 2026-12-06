import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renovationLineage } from "../../../../../tooling/test-runner/src/support/engine/renovationLineage";

import { requireValidDesignLineage } from "./requireValidDesignLineage";

void test("accepts a valid lineage and throws the first violation of an invalid one", (): void => {
  assert.doesNotThrow(() => requireValidDesignLineage(renovationLineage()));
  const lineage = renovationLineage();
  lineage.phases.push({ id: "survey", label: "again", requires: [] });
  assert.throws(() => requireValidDesignLineage(lineage), /design lineage "hall-renovation" is invalid at \$input\.phases/);
});
