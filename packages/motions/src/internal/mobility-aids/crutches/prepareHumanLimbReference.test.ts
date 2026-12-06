import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { prepareHumanLimbReference } from "./prepareHumanLimbReference";

describe("prepareHumanLimbReference", () => {
  test("reads upper and lower clinical angle triples for the selected limb and defaults missing bones to zero", () => {
    const pose: IAutoMoviePose = {
      skeleton: "humanoid",
      root: null,
      joints: [
        { bone: "rightUpperArm", flexion: 32, abduction: -14, twist: 8 },
        { bone: "rightLowerArm", flexion: 65, abduction: 0, twist: -20 },
      ],
    };

    assert.deepEqual(prepareHumanLimbReference("rightArm")(pose), {
      upper: [32, -14, 8],
      lower: [65, 0, -20],
    });
    assert.deepEqual(prepareHumanLimbReference("leftLeg")(pose), {
      upper: [0, 0, 0],
      lower: [0, 0, 0],
    });
  });
});
