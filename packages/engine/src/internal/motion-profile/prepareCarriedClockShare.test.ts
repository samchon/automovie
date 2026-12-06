import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCarriedClockShare } from "./prepareCarriedClockShare";

describe("prepareCarriedClockShare", () => {
  test("falls linearly from the whole share to none over the duration, then stays at none", () => {
    const share = prepareCarriedClockShare(4, "rate");
    assert.equal(share(0), 1);
    assert.equal(share(1), 0.75);
    assert.equal(share(4), 0);
    assert.equal(share(9), 0);
  });

  test("keeps the whole share for an infinite carry", () => {
    assert.equal(prepareCarriedClockShare(Infinity, "acceleration")(1e9), 1);
  });

  test("refuses a duration that is not positive only when sampled", () => {
    const share = prepareCarriedClockShare(0, "acceleration");
    assert.throws(() => share(0), /carried acceleration needs a positive duration/);
  });
});
