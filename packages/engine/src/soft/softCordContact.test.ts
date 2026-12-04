import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineSoftBody as SoftBody } from "../index";

describe("AutoMovieEngineSoftBody.prepareProjectSoftCordSelfContact", () => {
  test("projects the eligible suffix of a single cell in segment order", () => {
    const rest = [
      0, 3, 0,
      4, 3, 0,
      4, 5, 0,
      0, 5, 0,
      0, 1, 0,
      4, 1, 0,
    ];
    const position = new Float64Array(rest);
    const predicted = position.slice();
    const project = SoftBody.prepareProjectSoftCordSelfContact({
      count: 6,
      radius: 2,
      friction: 0,
    });
    const contacts = project({
      position,
      predicted,
      inverseMass: Float64Array.of(1, 0, 0, 0, 0, 0),
    });
    // The upper strip is two meters from the first segment and pushes its
    // only movable endpoint down by two. The lower strip then shares that point.
    const separated = rest.slice();
    separated[1] = 1;
    assert.deepEqual([...predicted], separated);
    assert.deepEqual([...position], rest);
    assert.equal(contacts, 2);
  });
});
