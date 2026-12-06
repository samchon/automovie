import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { identity } from "./identity";

test("records each new id and reports a repeat at its own path", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  const seen: Set<string> = new Set<string>();
  identity(out, "$input.sources[0]", "source", "tap", seen);
  identity(out, "$input.sources[1]", "source", "hose", seen);
  identity(out, "$input.sources[2]", "source", "tap", seen);
  assert.deepEqual([...seen], ["tap", "hose"]);
  assert.deepEqual(out.items, [
    {
      kind: "type",
      path: "$input.sources[2].id",
      expected: 'source id "tap" is duplicated',
      value: "tap",
      severity: "error",
    },
  ]);
});

test("compares ids exactly, blanks included", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  const seen: Set<string> = new Set<string>();
  for (const id of ["a", "A", " a", ""]) identity(out, "$p", "drain", id, seen);
  assert.deepEqual(out.items, []);
  identity(out, "$p", "drain", "", seen);
  assert.equal(out.items.length, 1);
});
