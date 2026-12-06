import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { unitPositive } from "./unitPositive";

describe("unitPositive", (): void => {
  test("admits the half-open interval (0, 1]", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    for (const [index, value] of [0, Number.MIN_VALUE, 1, 1 + Number.EPSILON, -0.5].entries())
      unitPositive(value, `$[${index}]`, "weight", collector);
    assert.deepEqual(collector.items.map(({ path }) => path), ["$[0]", "$[3]", "$[4]"]);
  });
});
