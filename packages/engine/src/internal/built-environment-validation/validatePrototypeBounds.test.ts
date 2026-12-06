import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validatePrototypeBounds } from "./validatePrototypeBounds";

void test("refuses each axis whose minimum is above its maximum", (): void => {
  const out = new AutoMovieEngineViolationCollector();
  validatePrototypeBounds(
    { min: { x: 0, y: 2, z: -1 }, max: { x: 0, y: 1, z: 1 } },
    "$input.populations[0].prototypeBounds",
    out,
  );
  assert.deepEqual(
    out.items.map((violation): [string, string] => [violation.path, violation.expected]),
    [["$input.populations[0].prototypeBounds.y", "population prototype y bounds must be ordered, but 2 is above 1"]],
  );
});
