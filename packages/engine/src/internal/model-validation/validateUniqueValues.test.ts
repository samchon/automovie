import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateUniqueValues } from "./validateUniqueValues";

describe("validateUniqueValues", (): void => {
  test("reports every repeat at its own entry path", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    validateUniqueValues(
      [
        ["a", "$[0]"],
        ["b", "$[1]"],
        ["a", "$[2]"],
      ],
      "part id",
      collector,
    );
    assert.deepEqual(collector.items.map(({ kind, path, value }) => [kind, path, value]), [["type", "$[2]", "a"]]);
  });
});
