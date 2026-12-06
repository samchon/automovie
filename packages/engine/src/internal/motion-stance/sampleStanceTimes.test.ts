import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sampleStanceTimes } from "./sampleStanceTimes";

describe("sampleStanceTimes", () => {
  test("samples the clock with both ends included", () => {
    assert.deepEqual(sampleStanceTimes(0.5, 4), [0, 0.25, 0.5]);
  });
  test("merges support boundaries in order without duplicates", () => {
    assert.deepEqual(sampleStanceTimes(0.5, 4, [0.25, 0.1, 0.5]), [0, 0.1, 0.25, 0.5]);
  });
  test("refuses a boundary outside the motion clock", () => {
    assert.throws(() => sampleStanceTimes(1, 4, [1.5]));
    assert.throws(() => sampleStanceTimes(1, 4, [-0.1]));
  });
  test("defaults to the film frame rate", () => {
    assert.equal(sampleStanceTimes(1).length, 25);
  });
});
