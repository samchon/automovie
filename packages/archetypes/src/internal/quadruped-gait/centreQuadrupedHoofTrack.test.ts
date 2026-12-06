import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { centreQuadrupedHoofTrack } from "./centreQuadrupedHoofTrack";

describe("centreQuadrupedHoofTrack", (): void => {
  test("moves the neutral hoof all the way to a position within half the travel", (): void => {
    assert.equal(centreQuadrupedHoofTrack(0.5, 1, 0.75), 0.75);
    assert.equal(centreQuadrupedHoofTrack(0.5, 1, 0.5), 0.5);
  });

  test("stops at half the travel on either side, whatever the travel's sign", (): void => {
    assert.equal(centreQuadrupedHoofTrack(0.5, 1, 2), 1);
    assert.equal(centreQuadrupedHoofTrack(0.5, -1, -2), 0);
  });

  test("keeps the neutral hoof on a stance that does not travel", (): void => {
    assert.equal(centreQuadrupedHoofTrack(0.5, 0, 2), 0.5);
  });
});
