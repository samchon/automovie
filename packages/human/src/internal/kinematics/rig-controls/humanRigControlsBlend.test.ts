import type { IAutoMovieHumanPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanRigControlsBlend } from "./humanRigControlsBlend";

const FROM: IAutoMovieHumanPose = {
  arms: { left: { elbow: { flexion: 60 } }, right: {} },
  head: { jaw: { opening: 24 } },
};
const TO: IAutoMovieHumanPose = {
  arms: { left: {}, right: { elbow: { flexion: 80 } } },
  head: { jaw: { opening: 8 } },
};

describe("humanRigControlsBlend", () => {
  test("blends degrees and millimetres from neutral and keeps each side's own control", () => {
    assert.deepEqual(humanRigControlsBlend(FROM, TO, 0.25), {
      arms: {
        left: { elbow: { flexion: 45 } },
        right: { elbow: { flexion: 20 } },
      },
      head: { jaw: { opening: 20 } },
    });
  });

  test("returns each end at weights zero and one", () => {
    assert.equal(humanRigControlsBlend(FROM, TO, 0).arms?.left.elbow?.flexion, 60);
    assert.equal(humanRigControlsBlend(FROM, TO, 1).arms?.right.elbow?.flexion, 80);
  });

  test("omits controls neutral in both poses", () => {
    assert.deepEqual(humanRigControlsBlend({}, {}, 0.5), {});
  });

  test("refuses a weight outside the closed unit interval", () => {
    for (const weight of [-0.1, 1.1]) assert.throws(() => humanRigControlsBlend(FROM, TO, weight), /closed-unit weight/);
  });
});
