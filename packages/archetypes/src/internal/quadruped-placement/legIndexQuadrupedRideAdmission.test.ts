import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { legIndexQuadrupedRideAdmission } from "./legIndexQuadrupedRideAdmission";

// Three legs: [0, 2), [2, 5) and [5, 6) metres along the path.
const plan = {
  legSpans: [
    { from: 0, span: 2, fastest: 1 },
    { from: 2, span: 3, fastest: 1 },
    { from: 5, span: 1, fastest: 1 },
  ],
};

describe("legIndexQuadrupedRideAdmission", (): void => {
  test("names the leg whose stretch holds the distance", (): void => {
    assert.equal(legIndexQuadrupedRideAdmission(plan, 0), 0);
    assert.equal(legIndexQuadrupedRideAdmission(plan, 1.5), 0);
    assert.equal(legIndexQuadrupedRideAdmission(plan, 3), 1);
    assert.equal(legIndexQuadrupedRideAdmission(plan, 5.5), 2);
  });

  test("gives a leg's end to the next leg", (): void => {
    assert.equal(legIndexQuadrupedRideAdmission(plan, 2), 1);
    assert.equal(legIndexQuadrupedRideAdmission(plan, 5), 2);
  });

  test("keeps the last leg past the end and the first before the start", (): void => {
    assert.equal(legIndexQuadrupedRideAdmission(plan, 9), 2);
    assert.equal(legIndexQuadrupedRideAdmission(plan, -1), 0);
    assert.equal(
      legIndexQuadrupedRideAdmission({ legSpans: [{ from: 0, span: 2, fastest: 1 }] }, 7),
      0,
    );
  });
});
