import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { positive } from "./positive";

test("admits any value strictly above zero, without an upper bound", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  positive(out, "$input.g", "gravity", 5e-324);
  positive(out, "$input.g", "gravity", Infinity);
  assert.deepEqual(out.items, []);
});

test("refuses zero and below as an open-lower-bound range finding", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  positive(out, "$input.g", "gravity", 0);
  positive(out, "$input.g", "gravity", -1);
  assert.deepEqual(out.items, [
    { kind: "range", path: "$input.g", expected: "gravity must be > 0, but was 0", value: 0, severity: "error" },
    { kind: "range", path: "$input.g", expected: "gravity must be > 0, but was -1", value: -1, severity: "error" },
  ]);
});
