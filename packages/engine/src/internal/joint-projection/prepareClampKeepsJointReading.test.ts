import type { IAutoMovieJointPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareClampKeepsJointReading } from "./prepareClampKeepsJointReading";

function joint(flexion: number | null, abduction: number | null, twist: number | null): IAutoMovieJointPose {
  return { bone: "leftUpperArm", flexion, abduction, twist };
}

describe("prepareClampKeepsJointReading", () => {
  const keeps = prepareClampKeepsJointReading(undefined);

  test("keeps a reading whose three clinical angles agree", () => {
    assert.equal(keeps(joint(30, -10, 5), joint(30, -10, 5)), true);
    assert.equal(keeps(joint(null, null, null), joint(0, 0, 0)), true);
  });

  test("refuses a reading that moved any one axis", () => {
    assert.equal(keeps(joint(30.01, -10, 5), joint(30, -10, 5)), false);
    assert.equal(keeps(joint(30, -10.01, 5), joint(30, -10, 5)), false);
    assert.equal(keeps(joint(30, -10, 5.01), joint(30, -10, 5)), false);
  });
});
