import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pushViolation } from "./pushViolation";

describe("pushViolation", (): void => {
  test("appends one error violation after the existing ones", (): void => {
    const first = { kind: "type", path: "$a", expected: "x", value: 0, severity: "error" } as IAutoMovieConstraintViolation;
    const violations: IAutoMovieConstraintViolation[] = [first];
    pushViolation(violations, "range", "$b", "within [0, 1]", 2);
    assert.deepEqual(violations, [first, { kind: "range", path: "$b", expected: "within [0, 1]", value: 2, severity: "error" }]);
  });
});
