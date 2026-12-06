import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { empty } from "./empty";

describe("empty", (): void => {
  test("a clean collector folds into a passing result with no events or trajectory", (): void => {
    assert.deepEqual(empty(new AutoMovieEngineViolationCollector()), {
      validation: { success: true },
      events: [],
      trajectory: null,
    });
  });

  test("collected findings are kept while events and trajectory stay empty", (): void => {
    const collector: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    collector.push("range", "$input.margin", "margin must be >= 0", -1);
    const result = empty(collector);
    assert.equal(result.validation.success, false);
    assert.deepEqual([result.events, result.trajectory], [[], null]);
  });
});
