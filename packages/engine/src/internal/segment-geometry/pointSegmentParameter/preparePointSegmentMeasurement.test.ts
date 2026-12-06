import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePointSegmentMeasurement } from "./preparePointSegmentMeasurement";

const v = (x: number, y: number, z: number) => ({ x, y, z });
const residual = (x: number, y: number, z: number): number[] => [x, y, z];

describe("preparePointSegmentMeasurement", () => {
  test("measures from the foot of the perpendicular inside the segment", () => {
    const read = preparePointSegmentMeasurement(v(0, 0, 0), v(10, 0, 0), residual);
    assert.deepEqual(read(v(3, 4, 0)), [0, -4, 0]);
  });

  test("clamps the foot to the nearer end", () => {
    const read = preparePointSegmentMeasurement(v(0, 0, 0), v(10, 0, 0), residual);
    assert.deepEqual(read(v(-2, 1, 0)), [2, -1, 0]);
    assert.deepEqual(read(v(13, 0, 4)), [-3, 0, -4]);
  });

  test("measures from the start of a zero-length segment", () => {
    const read = preparePointSegmentMeasurement(v(1, 1, 1), v(1, 1, 1), residual);
    assert.deepEqual(read(v(1, 4, 5)), [0, -3, -4]);
  });

  test("refuses a span or offset past binary64", () => {
    assert.throws(() => preparePointSegmentMeasurement(v(-1e308, 0, 0), v(1e308, 0, 0), residual)(v(0, 0, 0)), /overflow/);
    assert.throws(() => preparePointSegmentMeasurement(v(1e308, 0, 0), v(1e308, 1, 0), residual)(v(-1e308, 0, 0)), /overflow/);
  });
});
