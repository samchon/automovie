import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { window } from "./window";

test("admits a nonnegative start with an end after it, or no end", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  window(out, "$w", 0, 1);
  window(out, "$w", 2, null);
  assert.deepEqual(out.items, []);
});

test("refuses negative endpoints", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  window(out, "$w", -1, null);
  assert.deepEqual(out.items, [
    {
      kind: "range",
      path: "$w.start",
      expected: "activity start must be >= 0, but was -1",
      value: -1,
      severity: "error",
    },
  ]);
});

test("refuses an end at or before its start", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  window(out, "$w", 1, 1);
  window(out, "$w", 1, -2);
  assert.deepEqual(
    out.items.map((item) => [item.path, item.expected]),
    [
      ["$w.end", "activity end must be strictly after its start (1), but was 1"],
      ["$w.end", "activity end must be >= 0, but was -2"],
      ["$w.end", "activity end must be strictly after its start (1), but was -2"],
    ],
  );
});
