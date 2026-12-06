import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSameStanding } from "./prepareSameStanding";

describe("prepareSameStanding", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing = (): IAutoMovieMotionHumanPosture => structuredClone(motionActionContext(body, {}).entry.posture);

  test("knows the untouched standing posture and no other record", (): void => {
    const posture: IAutoMovieMotionHumanPosture = standing();
    const same = prepareSameStanding(body, "rightUpperArm", posture);
    assert.equal(same(posture), true);
    assert.equal(same(structuredClone(posture)), false);
  });

  test("notices the standing record changed in its root, heading or shoulder chain", (): void => {
    const edits: readonly ((posture: IAutoMovieMotionHumanPosture) => void)[] = [
      (p) => void (p.root.x += 0.01),
      (p) => void (p.yaw += 1),
      (p) => void (p.joints.spine = [1, 0, 0]),
      (p) => void (p.joints.rightUpperArm = [0, 0, 5]),
      (p) => void (p.joints.hips = [0, 2, 0]),
    ];
    for (const edit of edits) {
      const posture: IAutoMovieMotionHumanPosture = standing();
      const same = prepareSameStanding(body, "rightUpperArm", posture);
      edit(posture);
      assert.equal(same(posture), false, String(edit));
    }
  });

  test("ignores a change to a joint outside the shoulder's chain", (): void => {
    const posture: IAutoMovieMotionHumanPosture = standing();
    const same = prepareSameStanding(body, "rightUpperArm", posture);
    posture.joints.leftUpperArm = [0, 0, 30];
    assert.equal(same(posture), true);
  });
});
