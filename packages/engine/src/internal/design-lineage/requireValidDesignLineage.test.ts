import { assert, test } from "../../../../../test/src/support/unit";
import { renovationLineage } from "../../../../../test/src/support/engine/renovationLineage";

import { requireValidDesignLineage } from "./requireValidDesignLineage";

void test("accepts a valid lineage and throws the first violation of an invalid one", (): void => {
  assert.doesNotThrow(() => requireValidDesignLineage(renovationLineage()));
  const lineage = renovationLineage();
  lineage.phases.push({ id: "survey", label: "again", requires: [] });
  assert.throws(() => requireValidDesignLineage(lineage), /design lineage "hall-renovation" is invalid at \$input\.phases/);
});
