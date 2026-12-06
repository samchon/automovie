import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renovationLineage } from "../../../../../tooling/test-runner/src/support/engine/renovationLineage";

import { compareDesignVariants } from "./compareDesignVariants";
import { designLineageDecisionComparisons } from "./designLineageDecisionComparisons";

void test("compares each pair of a decision's options in code-unit order", (): void => {
  const lineage = renovationLineage();
  assert.deepEqual(designLineageDecisionComparisons(lineage, "d-interior"), [
    compareDesignVariants(lineage, "cool-stone", "warm-oak"),
  ]);
});

void test("compares every pair once when a decision has three options", (): void => {
  const lineage = renovationLineage();
  lineage.variants.push({ ...lineage.variants[0]!, id: "bare-plaster", label: "bare plaster", changes: [] });
  lineage.decisions[0]!.options = ["warm-oak", "bare-plaster", "cool-stone"];
  assert.deepEqual(
    designLineageDecisionComparisons(lineage, "d-interior").map((comparison): string[] => [comparison.left, comparison.right]),
    [
      ["bare-plaster", "cool-stone"],
      ["bare-plaster", "warm-oak"],
      ["cool-stone", "warm-oak"],
    ],
  );
});

void test("refuses an undeclared decision", (): void => {
  assert.throws(
    () => designLineageDecisionComparisons(renovationLineage(), "d-roof"),
    /design lineage "hall-renovation" has no decision "d-roof"/,
  );
});
