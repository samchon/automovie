import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameJointPose } from "./sameJointPose";

const pose = (flexion: number | null, abduction: number | null = 0, twist: number | null = 0) =>
  ({ bone: "neck", flexion, abduction, twist }) as never;

describe("sameJointPose", (): void => {
  test("matches the same bone and coordinates", (): void => {
    assert.equal(sameJointPose(pose(10, 5, -3), pose(10, 5, -3)), true);
    assert.equal(sameJointPose(pose(null), pose(null)), true);
  });

  test("keeps null, signed zero and other bones apart", (): void => {
    assert.equal(sameJointPose(pose(0), pose(-0)), false);
    assert.equal(sameJointPose(pose(null), pose(0)), false);
    assert.equal(sameJointPose(pose(0), { ...(pose(0) as object), bone: "head" } as never), false);
  });

  test("treats NaN as itself", (): void => {
    assert.equal(sameJointPose(pose(Number.NaN), pose(Number.NaN)), true);
  });
});
