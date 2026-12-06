import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { readPolarSectorPoint } from "./readPolarSectorPoint";

describe("readPolarSectorPoint", () => {
  function near(a: readonly number[], b: readonly number[]): boolean {
    return a.every((x, i) => Math.abs(x - b[i]!) <= 1e-12);
  }

  it("reads a circle of radius two with its tangent and centripetal acceleration", () => {
    const [p, d1, d2] = readPolarSectorPoint([2, 0, 0], Math.PI / 2);
    assert.ok(near(p, [0, 2]));
    assert.ok(near(d1, [-2, 0]));
    assert.ok(near(d2, [0, -2]));
    assert.equal(readPolarSectorPoint([2, 0, 0], 0)[2][0], -2);
  });

  it("adds a radial rate along the radius and twice it across", () => {
    const [, d1, d2] = readPolarSectorPoint([1, 3, 0], 0);
    assert.deepEqual(d1, [3, 1]);
    assert.deepEqual(d2, [-1, 6]);
  });
});
