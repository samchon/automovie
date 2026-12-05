import type { IAutoMoviePose } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { prepareHumanArmAnglesAngles } from "./prepareHumanArmAnglesAngles";

test("reads only the selected arm and its digits, with neutral missing angles", () => {
  const pose: IAutoMoviePose = {
    skeleton: "probe",
    root: null,
    joints: [
      { bone: "leftUpperArm", flexion: 12, abduction: null, twist: -5 },
      { bone: "leftHand", flexion: null, abduction: 5, twist: null },
      { bone: "leftThumbDistal", flexion: 20, abduction: null, twist: null },
      { bone: "rightLowerArm", flexion: 45, abduction: null, twist: 10 },
      { bone: "rightIndexDistal", flexion: 25, abduction: 3, twist: null },
    ],
  };
  assert.deepEqual(prepareHumanArmAnglesAngles("left")(pose), {
    upper: [12, 0, -5],
    lower: [0, 0, 0],
    hand: [0, 5, 0],
    fingers: { leftThumbDistal: [20, 0, 0] },
  });
  assert.deepEqual(prepareHumanArmAnglesAngles("right")(pose), {
    upper: [0, 0, 0],
    lower: [45, 0, 10],
    hand: [0, 0, 0],
    fingers: { rightIndexDistal: [25, 3, 0] },
  });
});
