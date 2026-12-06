import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { narrowBilinearRange } from "./narrowBilinearRange";

describe("narrowBilinearRange", () => {
  test("accepts a range at most 179 degrees wide within 1024 degrees", () => {
    assert.equal(narrowBilinearRange({ min: 0, max: 179 }), true);
    assert.equal(narrowBilinearRange({ min: 1024, max: 1024 }), true);
    assert.equal(narrowBilinearRange({ min: -1024, max: -900 }), true);
  });

  test("rejects a wider range", () => {
    assert.equal(narrowBilinearRange({ min: 0, max: 179.5 }), false);
  });

  test("rejects an end beyond 1024 degrees", () => {
    assert.equal(narrowBilinearRange({ min: -1025, max: -1000 }), false);
    assert.equal(narrowBilinearRange({ min: 1000, max: 1025 }), false);
  });
});
