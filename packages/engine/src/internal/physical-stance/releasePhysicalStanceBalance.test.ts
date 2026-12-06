import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { releasePhysicalStanceBalance } from "./releasePhysicalStanceBalance";

describe("releasePhysicalStanceBalance", () => {
  // The release load is 2.5% of the weight: 20 N for 800 N.
  test("releases an unbearing foot at or under the release load", () => {
    assert.equal(releasePhysicalStanceBalance({ bearing: 0, load: 20, weight: 800 }), true);
    assert.equal(releasePhysicalStanceBalance({ bearing: 0, load: 20.1, weight: 800 }), false);
  });

  test("keeps a bearing foot", () => {
    assert.equal(releasePhysicalStanceBalance({ bearing: 0.1, load: 0, weight: 800 }), false);
  });
});
