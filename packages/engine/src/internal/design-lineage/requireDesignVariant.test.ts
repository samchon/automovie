import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renovationLineage } from "../../../../../tooling/test-runner/src/support/engine/renovationLineage";

import { requireDesignVariant } from "./requireDesignVariant";

void test("returns the named variant record and refuses an undeclared one", (): void => {
  const lineage = renovationLineage();
  assert.strictEqual(requireDesignVariant(lineage, "warm-oak"), lineage.variants.find((v) => v.id === "warm-oak"));
  assert.throws(() => requireDesignVariant(lineage, "pink"), /has no design variant "pink"/);
});
