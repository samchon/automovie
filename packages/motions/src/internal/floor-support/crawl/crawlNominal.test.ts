import type { AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crawlNominal } from "./crawlNominal";

describe("crawlNominal", () => {
  test("puts each palm at its under-shoulder place and each knee under its hip joint at the knee's height", () => {
    const hips: Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>> = {
      leftUpperLeg: { x: 0.09, y: 0.9, z: -0.02 },
      rightUpperLeg: { x: -0.09, y: 0.91, z: -0.03 },
    };
    const palms: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: { x: 0.2, y: 0, z: 0.6 },
      right: { x: -0.2, y: 0, z: 0.61 },
    };
    const nominal = crawlNominal({
      under: (side: AutoMovieHumanSide): IAutoMovieVector3 => palms[side],
      local: (bone: AutoMovieHumanoidBone): IAutoMovieVector3 => hips[bone]!,
      knee: 0.06,
    });
    assert.deepEqual(nominal, {
      leftHand: palms.left,
      rightHand: palms.right,
      leftKnee: { x: 0.09, y: 0.06, z: -0.02 },
      rightKnee: { x: -0.09, y: 0.06, z: -0.03 },
    });
  });
});
