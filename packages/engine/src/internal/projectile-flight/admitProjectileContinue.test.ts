import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitProjectileContinue } from "./admitProjectileContinue";

describe("admitProjectileContinue", () => {
  test("admits a value inside its range", () => {
    admitProjectileContinue("drag", 0);
    admitProjectileContinue("restitution", 1, 1);
  });

  test("refuses a negative value", () => {
    assert.throws(
      () => admitProjectileContinue("drag", -0.1),
      (error: unknown) =>
        error instanceof RangeError &&
        error.message === "projectile drag must be non-negative, but was -0.1",
    );
  });

  test("refuses a value past its maximum", () => {
    assert.throws(
      () => admitProjectileContinue("restitution", 1.5, 1),
      (error: unknown) =>
        error instanceof RangeError &&
        error.message === "projectile restitution must be between 0 and 1, but was 1.5",
    );
  });
});
