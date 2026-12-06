import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMinimumJerk } from "./prepareMinimumJerk";
import { prepareMinimumJerkTime } from "./prepareMinimumJerkTime";

describe("prepareMinimumJerkTime", () => {
  const time = prepareMinimumJerkTime();

  test("inverts the share", () => {
    const { share } = prepareMinimumJerk();
    assert.equal(time(0.5), 0.5);
    for (const u of [0.05, 0.25, 0.6, 0.9, 0.999])
      assert.ok(Math.abs(time(share(u)) - u) <= 2 ** -40, `at ${u}`);
  });

  test("clamps travel outside the unit interval", () => {
    assert.equal(time(-0.5), 0);
    assert.equal(time(0), 0);
    assert.equal(time(1), 1);
    assert.equal(time(3), 1);
  });
});
