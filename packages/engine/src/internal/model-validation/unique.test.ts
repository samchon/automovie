import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { unique } from "./unique";

describe("unique", (): void => {
  test("reports each repeat after the first sighting and records every value", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    const seen = new Set<string>();
    for (const [index, value] of ["a", "b", "a", "a"].entries()) unique(seen, value, `$[${index}]`, "id", collector);
    assert.deepEqual([...seen], ["a", "b"]);
    assert.deepEqual(collector.items.map(({ kind, path }) => [kind, path]), [
      ["type", "$[2]"],
      ["type", "$[3]"],
    ]);
  });
});
