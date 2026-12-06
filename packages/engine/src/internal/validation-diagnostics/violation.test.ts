import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { violation } from "./violation";

test("violation builds one constraint row from its arguments", (): void => {
  assert.deepEqual(
    violation("range", "$.a", "a in [0, 1]", 2),
    {
      kind: "range",
      path: "$.a",
      expected: "a in [0, 1]",
      value: 2,
      severity: "error",
    },
    "defaults",
  );
  assert.deepEqual(
    violation("type", "$.b", "unique", "x", 0.5, "warning"),
    {
      kind: "type",
      path: "$.b",
      expected: "unique",
      value: "x",
      overshoot: 0.5,
      severity: "warning",
    },
    "given",
  );
});
