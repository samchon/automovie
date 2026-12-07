import assert from "node:assert/strict";
import { test } from "vitest";
import { renovationLineage } from "../test/engine/renovationLineage";

import { requireDesignVariant } from "./requireDesignVariant";

void test("returns the named variant record and refuses an undeclared one", (): void => {
  const lineage = renovationLineage();
  assert.strictEqual(requireDesignVariant(lineage, "warm-oak"), lineage.variants.find((v) => v.id === "warm-oak"));
  assert.throws(() => requireDesignVariant(lineage, "pink"), /has no design variant "pink"/);
});
