import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { articulatedRange } from "./articulatedRange";

describe("articulatedRange", () => {
  test("copies ordered endpoints, a point range included", () => {
    assert.deepEqual(articulatedRange({ type: "range", min: -10, max: 30 }), { min: -10, max: 30 });
    assert.deepEqual(articulatedRange({ type: "range", min: 5, max: 5 }), { min: 5, max: 5 });
  });

  test("refuses reversed endpoints", () => {
    assert.throws((): unknown => articulatedRange({ type: "range", min: 1, max: 0 }), /ordered endpoints/);
  });
});
