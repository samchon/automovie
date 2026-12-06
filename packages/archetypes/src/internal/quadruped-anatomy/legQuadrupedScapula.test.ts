import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { legQuadrupedScapula } from "./legQuadrupedScapula";

describe("legQuadrupedScapula", (): void => {
  test("is the right triangle's other leg", (): void => {
    assert.equal(legQuadrupedScapula(5, 3), 4);
    assert.equal(legQuadrupedScapula(5, -4), 3);
    assert.equal(legQuadrupedScapula(13, 12), 5);
  });

  test("is zero once the side reaches the hypotenuse", (): void => {
    assert.equal(legQuadrupedScapula(5, 5), 0);
    assert.equal(legQuadrupedScapula(5, 6), 0);
  });
});
