import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { requireValidEnvironment } from "./requireValidEnvironment";

function violation(path: string, expected: string, severity: IAutoMovieConstraintViolation["severity"]): IAutoMovieConstraintViolation {
  return { kind: "type", path, expected, value: null, severity };
}

test("passes a successful validation, warnings and all", (): void => {
  assert.doesNotThrow(() => requireValidEnvironment({ success: true }));
  assert.doesNotThrow(() => requireValidEnvironment({ success: true, warnings: [violation("$input.a", "a note", "warning")] }));
});

test("reports the first non-warning violation at its path", (): void => {
  assert.throws(
    () =>
      requireValidEnvironment({
        success: false,
        violations: [violation("$input.a", "a note", "warning"), violation("$input.b", "a closed ring", "error"), violation("$input.c", "later", "error")],
      }),
    /^Error: \$input\.b: a closed ring$/,
  );
});

test("reports a generic failure when only warnings are listed", (): void => {
  assert.throws(
    () => requireValidEnvironment({ success: false, violations: [violation("$input.a", "a note", "warning")] }),
    /^Error: invalid environment$/,
  );
});
