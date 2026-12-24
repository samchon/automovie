import { AutoMovieGeometryRigOperations as Rig } from "../../operations/AutoMovieGeometryRigOperations";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { describe, test } from "vitest";
import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { HELPER_TEST_SKELETON } from "../test/helper-joints/HELPER_TEST_SKELETON";

const CONTACT: number = 40;

/**
 * The synthetic head with a lower lid beside the upper, the upper closing
 * against it at `CONTACT`; ranges and contact are test inputs.
 */
const SKELETON: IAutoMovieSkeleton = {
  ...HELPER_TEST_SKELETON,
  helpers: [
    ...HELPER_TEST_SKELETON.helpers!.map(
      (helper: IAutoMovieHelperBone): IAutoMovieHelperBone =>
        helper.bone === "leftUpperLid"
          ? {
              ...helper,
              closure: { opposite: "leftLowerLid", axis: "flexion", contact: CONTACT },
            }
          : helper,
    ),
    {
      bone: "leftLowerLid",
      parent: "head",
      rest: HELPER_TEST_SKELETON.helpers![0]!.rest,
      constraint: { flexion: { min: -50, max: 30 }, abduction: null, twist: null },
    },
  ],
};

function lids(upper: number, lower: number, eye: number = 0): IAutoMoviePose {
  return {
    skeleton: SKELETON.id,
    root: null,
    joints: [{ bone: "leftEye", flexion: eye, abduction: null, twist: null }],
    helpers: [
      { bone: "leftUpperLid", flexion: upper, abduction: null, twist: null },
      { bone: "leftLowerLid", flexion: lower, abduction: null, twist: null },
    ],
  };
}

function angle(pose: IAutoMoviePose, bone: IAutoMovieHelperPose["bone"]): number {
  return pose.helpers?.find((h: IAutoMovieHelperPose): boolean => h.bone === bone)?.flexion ?? 0;
}

describe("prepareCloseHelpers through Rig.prepareResolveHelperFollow", (): void => {
  const resolve = Rig.prepareResolveHelperFollow(SKELETON);

  test("stops the closing turns at contact for any sum and keeps a sum short of it", (): void => {
    for (let upper: number = -30; upper <= 50; upper += 5)
      for (let lower: number = -50; lower <= 30; lower += 5) {
        const closed: IAutoMoviePose = resolve(lids(upper, lower));
        const u: number = angle(closed, "leftUpperLid");
        const l: number = angle(closed, "leftLowerLid");
        const sum: number = upper - lower;
        if (sum <= CONTACT) {
          assert.equal(u, upper, `${upper}, ${lower}`);
          assert.equal(l, lower, `${upper}, ${lower}`);
          continue;
        }
        assert.ok(nclose(u - l, CONTACT, 1e-12), `${upper}, ${lower}: ${u - l}`);
        // A closing turn gives back only toward zero, an opening one not at all.
        assert.ok(u <= upper && u >= Math.min(upper, 0), `${upper}, ${lower}: ${u}`);
        assert.ok(l >= lower && l <= Math.max(lower, 0), `${upper}, ${lower}: ${l}`);
        if (upper > 0 && lower < 0)
          assert.ok(nclose(u * -lower, -l * upper, 1e-9), `${upper}, ${lower}: shares`);
      }
  });

  test("returns the pose itself when no pair passes its contact", (): void => {
    const open: IAutoMoviePose = lids(10, -10);
    assert.equal(resolve(open), open);
  });
});
