import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { bilinearBoundaries } from "./bilinearBoundaries";

describe("bilinearBoundaries", () => {
  test("reads both ends with their half-angle cosine and sine", () => {
    // Half of -90 and 90 degrees is -/+ pi/4.
    const ends = bilinearBoundaries({ min: -90, max: 90 });
    assert.equal(ends.length, 2);
    assert.equal(ends[0]!.angle, -90);
    assert.equal(ends[1]!.angle, 90);
    for (const end of ends) assert.ok(Math.abs(end.cosine - Math.SQRT1_2) <= 2e-16, `${end.cosine}`);
    assert.ok(Math.abs(ends[0]!.sine + Math.SQRT1_2) <= 2e-16, `${ends[0]!.sine}`);
    assert.ok(Math.abs(ends[1]!.sine - Math.SQRT1_2) <= 2e-16, `${ends[1]!.sine}`);
  });

  test("reads a fixed axis once", () => {
    assert.deepEqual(bilinearBoundaries({ min: 0, max: 0 }), [{ angle: 0, cosine: 1, sine: 0 }]);
  });

  test("keeps both zero signs as separate ends", () => {
    const ends = bilinearBoundaries({ min: 0, max: -0 });
    assert.equal(ends.length, 2);
    assert.equal(Object.is(ends[1]!.sine, -0), true);
  });
});
