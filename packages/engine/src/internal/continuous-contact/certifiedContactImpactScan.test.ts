import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { certifiedContactImpactScan } from "./certifiedContactImpactScan";

describe("certifiedContactImpactScan", () => {
  test("passes a non-negative or absent speed bound", () => {
    assert.equal(certifiedContactImpactScan(0, "ball"), 0);
    assert.equal(certifiedContactImpactScan(3.5, "ball"), 3.5);
    assert.equal(certifiedContactImpactScan(undefined, "ball"), undefined);
  });

  test("refuses a negative speed bound naming its owner", () => {
    assert.throws(
      () => certifiedContactImpactScan(-1, "ball"),
      (error: unknown) =>
        error instanceof RangeError && error.message === "Contact ball states a negative speed bound",
    );
  });
});
