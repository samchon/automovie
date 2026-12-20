import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { roundToThousandths } from "./roundToThousandths";

describe("roundToThousandths", () => {
  test("rounds to the nearest thousandth and keeps a value too large to scale", () => {
    assert.equal(roundToThousandths(1.2344), 1.234);
    assert.equal(roundToThousandths(1.2346), 1.235);
    assert.equal(roundToThousandths(Number.MAX_VALUE), Number.MAX_VALUE);
  });
});
