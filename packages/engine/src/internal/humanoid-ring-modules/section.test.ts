import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { section } from "./section";

describe("section", (): void => {
  test("keeps the girth circle's area: depth times breadth is r squared", (): void => {
    const centre = { x: 0, y: 1, z: 0 };
    const result = section(centre, 0.1, 0.125);
    assert.equal(result.centre, centre);
    assert.equal(result.breadth, 0.125);
    assert.ok(Math.abs(result.depth * result.breadth - 0.01) <= 1e-15);
  });

  test("is a circle when breadth equals the radius", (): void => {
    // 0.5 and its square are exact in binary, so r²/r reads r to the bit.
    assert.equal(section({ x: 0, y: 0, z: 0 }, 0.5, 0.5).depth, 0.5);
  });
});
