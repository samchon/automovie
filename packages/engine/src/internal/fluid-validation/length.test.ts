import { assert, test } from "../../../../../test/src/support/unit";
import { ViolationCollector } from "../validation-diagnostics/ViolationCollector";
import { length } from "./length";

test("admits exactly one value per cell", () => {
  const out: ViolationCollector = new ViolationCollector();
  length(out, "$input.bed", "bed", 6, 6);
  assert.deepEqual(out.items, []);
});

test("refuses any other length, reporting the actual one", () => {
  const out: ViolationCollector = new ViolationCollector();
  length(out, "$input.bed", "bed", 5, 6);
  assert.deepEqual(out.items, [
    {
      kind: "type",
      path: "$input.bed",
      expected: "bed must hold exactly one value per cell (6), but held 5",
      value: 5,
      severity: "error",
    },
  ]);
});
