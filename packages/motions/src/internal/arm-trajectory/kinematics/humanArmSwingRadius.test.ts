import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_ARM_CHART_SCALE } from "./HUMAN_ARM_CHART_SCALE";
import { humanArmSwingRadius } from "./humanArmSwingRadius";

describe("humanArmSwingRadius", () => {
  test("reaches the farther end's swing-plane radius", () => {
    // The first two coordinates are the swing chart's; the third is not read.
    const c = {
      rest: [
        [300, 400, 9e9],
        [0, 0, 0],
      ],
      back: [
        [120, -160, 0],
        [0, 0, 0],
      ],
    };
    assert.equal(humanArmSwingRadius(c, 0), 500);
    assert.equal(humanArmSwingRadius({ rest: c.back, back: c.rest }, 0), 500);
  });

  test("never reads less than the chart's scale, near the chart's pole", () => {
    const c = { rest: [[1, 2, 3]], back: [[-2, 1, 0]] };
    assert.equal(humanArmSwingRadius(c, 0), HUMAN_ARM_CHART_SCALE);
  });

  test("reads each arm's own ends", () => {
    const c = {
      rest: [
        [0, 0, 0],
        [0, 600, 0],
      ],
      back: [
        [0, 0, 0],
        [-800, 0, 0],
      ],
    };
    assert.equal(humanArmSwingRadius(c, 1), 800);
  });
});
