import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareGroundImprintStamp } from "./prepareGroundImprintStamp";

describe("prepareGroundImprintStamp", () => {
  // A 1 m square on a 0.25 m grid, 0.5 deep.
  const read = prepareGroundImprintStamp({ left: 0, right: 1, near: 0, far: 1 }, 4, 0.5);

  test("is the full depth one cell inside the edge", () => {
    assert.equal(read(0.5, 0.5), 0.5);
    assert.equal(read(0.25, 0.75), 0.5);
  });

  test("ramps linearly to zero on the boundary along each axis", () => {
    assert.equal(read(0, 0.5), 0);
    assert.equal(read(0.125, 0.5), 0.25);
    assert.equal(read(0.125, 0.125), 0.125);
  });
});
