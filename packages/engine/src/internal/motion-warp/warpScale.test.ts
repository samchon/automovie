import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { warpScale } from "./warpScale";

describe("warpScale", () => {
  test("maps each axis travel onto the travel to the goal", () => {
    const scale = warpScale({ x: 0, y: 1, z: 2 }, { x: 2, y: 3, z: 6 }, { x: 4, y: 0, z: 4 });
    assert.deepEqual(scale, { factors: { x: 2, y: -0.5, z: 0.5 }, rest: { x: 0, y: 0, z: 0 } });
  });
  test("leaves an axis with under a millimetre of travel to a displacement", () => {
    const scale = warpScale({ x: 0, y: 0, z: 0 }, { x: 1, y: 0.0005, z: 0 }, { x: 1, y: 2, z: -3 });
    assert.deepEqual(scale.factors, { x: 1, y: 1, z: 1 });
    assert.deepEqual(scale.rest, { x: 0, y: 2 - 0.0005, z: -3 });
  });
});
