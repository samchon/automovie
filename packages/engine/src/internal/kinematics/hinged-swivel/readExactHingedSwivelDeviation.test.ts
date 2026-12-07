import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readExactHingedSwivelDeviation } from "./readExactHingedSwivelDeviation";

describe("readExactHingedSwivelDeviation", () => {
  test("reads the exact deviation when deferred and the bound otherwise", () => {
    assert.equal(readExactHingedSwivelDeviation({ overshoot: 0, deviation: 2 }), 2);
    assert.equal(
      readExactHingedSwivelDeviation({ overshoot: 0, deviation: 2, exact: () => 3 }),
      3,
    );
  });
});
