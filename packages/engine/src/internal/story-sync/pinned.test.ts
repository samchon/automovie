import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pinned } from "./pinned";

describe("pinned", (): void => {
  test("maps local seconds to story seconds by origin and rate", (): void => {
    assert.equal(pinned({ originSeconds: 10 }, 2.5), 12.5);
    assert.equal(pinned({ originSeconds: 10, rate: 0.5 }, 3), 11.5);
    assert.equal(pinned({ originSeconds: -1, rate: 2 }, 0), -1);
  });

  test("refuses a scale or a sum that overflows binary64", (): void => {
    assert.equal(pinned({ originSeconds: 0, rate: Number.MAX_VALUE }, 2), null);
    assert.equal(pinned({ originSeconds: Number.MAX_VALUE, rate: 1 }, Number.MAX_VALUE), null);
  });
});
