import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { countAtLeast } from "./countAtLeast";

describe("countAtLeast", () => {
  test("accepts the least count and above and names the label below it", () => {
    countAtLeast(3, 3, "cells");
    countAtLeast(4, 3, "cells");
    assert.throws(() => countAtLeast(2, 3, "cells"), /^Error: cells must be a safe integer >= 3$/);
  });
});
