import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clinicalDeviation } from "./clinicalDeviation";

describe("clinicalDeviation", (): void => {
  test("is the squared clinical distance from neutral", (): void => {
    assert.equal(clinicalDeviation({ flexion: 3, abduction: 4, twist: 12 }), 169);
    assert.equal(clinicalDeviation({ flexion: -3, abduction: 0, twist: 0 }), 9);
    assert.equal(clinicalDeviation({ flexion: 0, abduction: 0, twist: 0 }), 0);
  });
});
