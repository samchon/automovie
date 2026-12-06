import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { physicalShapeGjkCast } from "./physicalShapeGjkCast";

describe("physicalShapeGjkCast", () => {
  it("joins both placements' cores and widens by the larger radius plus the stray", () => {
    const from = { points: [{ x: 0, y: 0, z: 0 }], radius: 0.1 };
    const to = { points: [{ x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }], radius: 0.25 };
    const cast = physicalShapeGjkCast(from, to, 0.5);
    assert.deepEqual(cast.points, [...from.points, ...to.points]);
    assert.equal(cast.radius, 0.75);
    assert.equal(physicalShapeGjkCast(to, from, 0).radius, 0.25);
  });
});
