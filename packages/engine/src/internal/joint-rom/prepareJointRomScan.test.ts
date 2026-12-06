import type { IAutoMovieJointPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJointRomScan } from "./prepareJointRomScan";

function angles(values: Partial<Omit<IAutoMovieJointPose, "bone">>): IAutoMovieJointPose {
  return { bone: "leftUpperArm", flexion: null, abduction: null, twist: null, ...values };
}

describe("prepareJointRomScan", () => {
  test("totals every reported overshoot of a joint and admits the boundaries", () => {
    const scan = prepareJointRomScan("leftUpperArm", { flexion: { min: 10, max: 30 }, abduction: null, twist: { min: -5, max: 5 } });
    assert.equal(scan(angles({ flexion: 10, twist: 5 })), 0);
    // 12 below flexion, 7 off the immobile abduction, 3 past twist.
    assert.equal(scan(angles({ flexion: -2, abduction: -7, twist: 8 })), 22);
  });
});
