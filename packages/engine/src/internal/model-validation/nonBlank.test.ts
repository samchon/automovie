import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { nonBlank } from "./nonBlank";

describe("nonBlank", (): void => {
  test("reports only an empty or whitespace-only string", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    nonBlank(" a ", "$a", "name", collector);
    nonBlank(" \t\n", "$b", "name", collector);
    nonBlank("", "$c", "name", collector);
    assert.deepEqual(collector.items.map(({ kind, path, value }) => [kind, path, value]), [
      ["type", "$b", " \t\n"],
      ["type", "$c", ""],
    ]);
  });
});
