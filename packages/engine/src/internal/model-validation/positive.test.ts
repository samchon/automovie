import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { positive } from "./positive";

describe("positive", (): void => {
  test("reports zero and negative values", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    for (const [index, value] of [Number.MIN_VALUE, 0, -1].entries()) positive(value, `$[${index}]`, "size", collector);
    assert.deepEqual(collector.items.map(({ kind, path }) => [kind, path]), [
      ["range", "$[1]"],
      ["range", "$[2]"],
    ]);
  });
});
