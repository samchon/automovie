import type { IAutoMovieGait, IAutoMovieProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { bindProfileGaits } from "./bindProfileGaits";

const WALK: IAutoMovieGait = {
  name: "walk",
  period: 2,
  limbs: [{ bone: "leftUpperLeg", phase: 0, duty: 0.5, amplitude: 10 }],
};
const TROT: IAutoMovieGait = { ...WALK, name: "trot", period: 1 };

function profile(gaits?: IAutoMovieGait[]): IAutoMovieProfile {
  return { id: "horse", name: "Horse", drivers: [], limits: [], ...(gaits === undefined ? {} : { gaits }) };
}

describe("bindProfileGaits", () => {
  test("bakes each declared gait under the profile-scoped id, in order", () => {
    const motions = bindProfileGaits(profile([WALK, TROT]), "quadruped", 4);
    assert.deepEqual(
      motions.map((motion) => [motion.id, motion.skeleton, motion.duration, motion.keyframes.length]),
      [
        ["horse:walk", "quadruped", 2, 5],
        ["horse:trot", "quadruped", 1, 5],
      ],
    );
  });

  test("binds nothing for a profile without gaits", () => {
    assert.deepEqual(bindProfileGaits(profile(), "quadruped", 4), []);
  });

  test("refuses a repeated gait name", () => {
    assert.throws(() => bindProfileGaits(profile([WALK, { ...TROT, name: "walk" }]), "quadruped", 4), /duplicate profile gait name walk/);
  });
});
