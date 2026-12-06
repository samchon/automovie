import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareLeafShare } from "./prepareLeafShare";

describe("prepareLeafShare", () => {
  test("is linear when both end rates are the chord's", () => {
    const share = prepareLeafShare(0.2, 0.6, 0.1, 0.1, 4);
    assert.ok(Math.abs(share(1) - 0.3) < 1e-15);
    assert.ok(Math.abs(share(3) - 0.5) < 1e-15);
  });

  test("meets both ends with their rates by distance: a cubic Hermite", () => {
    const share = prepareLeafShare(0, 1, 0.5, 2, 1);
    assert.equal(share(0), 0);
    assert.ok(Math.abs(share(1) - 1) < 1e-15);
    const h: number = 1e-6;
    assert.ok(Math.abs((share(h) - share(0)) / h - 0.5) < 1e-5);
    assert.ok(Math.abs((share(1) - share(1 - h)) / h - 2) < 1e-5);
  });
});
