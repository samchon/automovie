import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { humanArmShapeBoxExtrema } from "./humanArmShapeBoxExtrema";

describe("arm shape box extrema", () => {
  it("packs each axis independently with lower bounds first", () => {
    const bounds = humanArmShapeBoxExtrema([
      { x: 3, y: -5, z: 2 },
      { x: -4, y: 7, z: 1 },
      { x: 2, y: 4, z: -6 },
    ]);
    assert.deepEqual(bounds, new Float64Array([-4, -5, -6, 3, 7, 2]));
  });
});
