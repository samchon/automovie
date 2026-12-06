import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareLieDownShift } from "./prepareLieDownShift";

describe("prepareLieDownShift", () => {
  test("shifts a pelvis back over the standing spot along the floor only", () => {
    const shift = prepareLieDownShift({ stood: { x: 1.5, y: 0.9, z: -2 } });
    assert.deepEqual(shift({ x: 1.2, y: 0.3, z: -1.5 }), { x: 1.5 - 1.2, y: 0, z: -2 + 1.5 });
    assert.deepEqual(shift({ x: 1.5, y: 0.2, z: -2 }), { x: 0, y: 0, z: 0 });
  });
});
