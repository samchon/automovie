import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { openRootCount } from "./openRootCount";

describe("openRootCount", () => {
  test("subtracts the upper variation count", () => {
    assert.equal(
      openRootCount({ root: false, variations: 3 }, { root: false, variations: 1 }),
      2,
    );
  });

  test("excludes a root at the upper end but not at the lower", () => {
    assert.equal(
      openRootCount({ root: true, variations: 3 }, { root: true, variations: 1 }),
      1,
    );
  });
});
