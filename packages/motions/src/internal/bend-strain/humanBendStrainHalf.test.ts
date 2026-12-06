import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanBendStrainHalf } from "./humanBendStrainHalf";

test("reads half the width of a moving axis", (): void => {
  assert.equal(humanBendStrainHalf({ min: -40, max: 160 }), 100);
  assert.equal(humanBendStrainHalf({ min: 10, max: 11 }), 0.5);
});

test("reads no half for a missing, fixed or inverted axis", (): void => {
  assert.equal(humanBendStrainHalf(null), null);
  assert.equal(humanBendStrainHalf({ min: 5, max: 5 }), null);
  assert.equal(humanBendStrainHalf({ min: 5, max: -5 }), null);
});
