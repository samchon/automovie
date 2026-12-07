import assert from "node:assert/strict";
import { test } from "vitest";
import { renovationLineage } from "../test/engine/renovationLineage";

import { compareDesignVariants } from "./compareDesignVariants";
import { designLineageCompare } from "./designLineageCompare";

void test("compares two variants of a valid lineage", (): void => {
  const lineage = renovationLineage();
  assert.deepEqual(
    designLineageCompare(lineage, "warm-oak", "cool-stone"),
    compareDesignVariants(lineage, "warm-oak", "cool-stone"),
  );
});

void test("refuses an invalid lineage before comparing", (): void => {
  const lineage = renovationLineage();
  lineage.phases.push({ id: "survey", label: "again", requires: [] });
  assert.throws(
    () => designLineageCompare(lineage, "warm-oak", "cool-stone"),
    /design lineage "hall-renovation" is invalid at \$input\.phases/,
  );
});
