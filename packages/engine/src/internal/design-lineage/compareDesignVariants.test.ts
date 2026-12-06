import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renovationLineage } from "../../../../../tooling/test-runner/src/support/engine/renovationLineage";

import { compareDesignVariants } from "./compareDesignVariants";

void test("lists every differing subject aspect and the untouched subjects", (): void => {
  const comparison = compareDesignVariants(renovationLineage(), "cool-stone", "warm-oak");
  assert.equal(comparison.revision, "r2");
  assert.equal(comparison.left, "cool-stone");
  assert.equal(comparison.right, "warm-oak");
  // The shared lime plaster on the north wall is no difference.
  assert.deepEqual(comparison.differences, [
    { subject: "floor-oak", aspect: "material", left: "limestone-honed", right: "oak-rift-sawn" },
    { subject: "floor-oak", aspect: "pattern", left: "stack-bond", right: "herringbone" },
    { subject: "pendant-lamp", aspect: "lighting", left: "4000K", right: "2700K" },
    { subject: "room-main", aspect: "layout", left: null, right: "open" },
    { subject: "window-north", aspect: "material", left: "bronze-frame", right: null },
  ]);
  assert.deepEqual(comparison.common, [
    "door-leaf",
    "oak-texture",
    "opening-door",
    "shoring-frame",
    "wall-south",
    "wall-west",
  ]);
});

void test("refuses variants of different revisions and an undeclared variant", (): void => {
  assert.throws(
    () => compareDesignVariants(renovationLineage(), "legacy-scheme", "warm-oak"),
    /design lineage "hall-renovation" cannot compare variant "legacy-scheme" of revision "r1" with variant "warm-oak" of revision "r2"/,
  );
  assert.throws(() => compareDesignVariants(renovationLineage(), "warm-oak", "pink"), /has no design variant "pink"/);
});
