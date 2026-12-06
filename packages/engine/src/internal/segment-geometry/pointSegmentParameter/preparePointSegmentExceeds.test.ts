import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePointSegmentExceeds } from "./preparePointSegmentExceeds";

const v = (x: number, y: number, z: number) => ({ x, y, z });

describe("preparePointSegmentExceeds", () => {
  test("answers whether the point lies strictly beyond the radius", () => {
    const exceeds = preparePointSegmentExceeds(v(0, 0, 0), v(10, 0, 0), 5);
    // (3, 4, 0) is 4 m off the segment, (3, 3, 4) exactly 5 m, (3, 0, 5.000001) beyond.
    assert.deepEqual([exceeds(v(3, 4, 0)), exceeds(v(3, 3, 4)), exceeds(v(3, 0, 5.000001))], [false, false, true]);
  });

  test("decides by the scaled norm for a radius outside the ordinary square range", () => {
    const tiny = preparePointSegmentExceeds(v(0, 0, 0), v(1, 0, 0), 1e-200);
    assert.deepEqual([tiny(v(0.5, 1e-200, 0)), tiny(v(0.5, 2e-200, 0))], [false, true]);
    const huge = preparePointSegmentExceeds(v(0, 0, 0), v(1e200, 0, 0), 1e200);
    assert.deepEqual([huge(v(5e199, 1e200, 0)), huge(v(5e199, 2e200, 0))], [false, true]);
  });

  test("refuses a span that vanishes beside a far offset", () => {
    // A 1 m span scaled by a 1e200 m offset squares to zero.
    const exceeds = preparePointSegmentExceeds(v(0, 0, 0), v(1, 0, 0), 1e200);
    assert.throws(() => exceeds(v(0.5, 1e200, 0)), /nonzero scaled span/);
  });
});
