import { assert, test } from "../../../../../test/src/support/unit";
import { ViolationCollector } from "../validation-diagnostics/ViolationCollector";
import { count } from "./count";

test("admits a collection at its budget", () => {
  const out: ViolationCollector = new ViolationCollector();
  count(out, "$input.sources", "sources", 4, 4);
  assert.deepEqual(out.items, []);
});

test("refuses a collection over its budget with the excess as overshoot", () => {
  const out: ViolationCollector = new ViolationCollector();
  count(out, "$input.sources", "sources", 7, 4);
  assert.deepEqual(out.items, [
    {
      kind: "range",
      path: "$input.sources",
      expected: "a fluid domain may declare at most 4 sources, but declared 7",
      value: 7,
      overshoot: 3,
      severity: "error",
    },
  ]);
});
