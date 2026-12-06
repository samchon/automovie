import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { toValidation } from "./toValidation";

const ERROR: IAutoMovieConstraintViolation = { kind: "range", path: "$a", expected: "a", value: 1, severity: "error" };
const WARNING: IAutoMovieConstraintViolation = { kind: "physics", path: "$b", expected: "b", value: 2, severity: "warning" };

describe("toValidation", (): void => {
  test("no findings pass bare", (): void => {
    assert.deepEqual(toValidation([]), { success: true });
  });

  test("warnings alone pass and are kept", (): void => {
    assert.deepEqual(toValidation([WARNING]), { success: true, warnings: [WARNING] });
  });

  test("any error fails with every finding in order", (): void => {
    assert.deepEqual(toValidation([WARNING, ERROR]), { success: false, violations: [WARNING, ERROR] });
  });
});
