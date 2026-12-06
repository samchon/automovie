import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { integer } from "./integer";

test("admits integers on the closed bounds", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  for (const value of [1, 5, 10]) integer(out, "$p", "max steps", value, 1, 10);
  integer(out, "$p", "grid rows", Number.MAX_SAFE_INTEGER, 1, Infinity);
  assert.deepEqual(out.items, []);
});

test("refuses values outside the bounds, fractions and unsafe magnitudes", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  for (const value of [0, 11, 2.5]) integer(out, "$p", "max steps", value, 1, 10);
  integer(out, "$p", "grid rows", 2 ** 53, 1, Infinity);
  assert.deepEqual(
    out.items.map((item) => [item.kind, item.expected, item.value]),
    [
      ["type", "max steps must be an integer within [1, 10]", 0],
      ["type", "max steps must be an integer within [1, 10]", 11],
      ["type", "max steps must be an integer within [1, 10]", 2.5],
      ["type", "grid rows must be an integer within [1, Infinity]", 2 ** 53],
    ],
  );
});
