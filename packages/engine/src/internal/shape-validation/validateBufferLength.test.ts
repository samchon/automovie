import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateBufferLength } from "./validateBufferLength";

describe("validateBufferLength", (): void => {
  test("reports a length other than the expected one", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    validateBufferLength([1, 2, 3], 3, "$a", "normals follow positions", collector);
    validateBufferLength([1, 2], 3, "$b", "normals follow positions", collector);
    assert.deepEqual(collector.items.map(({ kind, path, value }) => [kind, path, value]), [["type", "$b", 2]]);
  });
});
