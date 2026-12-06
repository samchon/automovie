import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { footLiftRefusal } from "./footLiftRefusal";

test("refuses a heel lift as reach on the lift axis, with the feasible range only when known", () => {
  const bounded = footLiftRefusal("left", 0.2, 0.08);
  assert.equal(bounded.kind, "reach");
  assert.equal(bounded.axis, "lift");
  assert.equal(bounded.value, 0.2);
  assert.deepEqual(bounded.feasible, { kind: "range", minimum: 0, maximum: 0.08, unit: "m" });
  assert.ok(bounded.reason.includes("left foot") && bounded.reason.includes("0.200 m"));
  assert.equal(footLiftRefusal("right", -0.01).feasible, undefined);
});
