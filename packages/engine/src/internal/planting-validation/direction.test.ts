import { assert, test } from "../../../../../test/src/support/unit";
import { ViolationCollector } from "../validation-diagnostics/ViolationCollector";
import { direction } from "./direction";

test("admits any vector with a non-zero squared length", () => {
  const out: ViolationCollector = new ViolationCollector();
  direction(out, "$input.axis", "trunk axis", { x: 0, y: 1, z: 0 });
  direction(out, "$input.axis", "trunk axis", { x: -3, y: 0, z: 4 });
  assert.deepEqual(out.items, []);
});

test("refuses the zero vector as a type violation naming its label", () => {
  const out: ViolationCollector = new ViolationCollector();
  direction(out, "$input.axis", "trunk axis", { x: 0, y: 0, z: 0 });
  assert.deepEqual(out.items, [
    {
      kind: "type",
      path: "$input.axis",
      expected: "trunk axis must be a non-zero vector",
      value: { x: 0, y: 0, z: 0 },
      severity: "error",
    },
  ]);
});

test("refuses a vector whose squared length underflows to zero", () => {
  // 1e-200 squared is below the smallest subnormal, so the sum is exactly 0.
  const out: ViolationCollector = new ViolationCollector();
  direction(out, "$p", "child direction", { x: 1e-200, y: 0, z: 0 });
  assert.equal(out.items.length, 1);
});
