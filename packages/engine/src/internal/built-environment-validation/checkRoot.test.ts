import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { checkRoot } from "./checkRoot";

void test("requires a declared root with no parent", (): void => {
  const parents = new Map<string, string | null>([["base", null], ["door", "base"]]);
  const collector = new AutoMovieEngineViolationCollector();
  checkRoot(parents, "base", "a", "unit root", collector);
  checkRoot(parents, "ghost", "b", "unit root", collector);
  checkRoot(parents, "door", "c", "unit root", collector);
  assert.deepEqual(collector.items.map((v) => [v.path, v.expected]), [
    ["b", 'unit root "ghost" does not resolve'],
    ["c", 'unit root "door" must have no parent'],
  ]);
});
