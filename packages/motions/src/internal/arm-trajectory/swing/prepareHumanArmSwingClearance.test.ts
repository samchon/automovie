import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { motionHumanBody } from "../../../../../../test/src/support/human/motionHumanBody";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { prepareHumanArmCarriage } from "./prepareHumanArmCarriage";
import { prepareHumanArmSwingClearance } from "./prepareHumanArmSwingClearance";

interface ICountedBody {
  readonly body: IAutoMovieMotionHumanBody;
  readonly counts: {
    resolveMap: number;
    preparePose: number;
  };
}

function createCountedBody(source: IAutoMovieMotionHumanBody): ICountedBody {
  const counts: { resolveMap: number; preparePose: number } = {
    resolveMap: 0,
    preparePose: 0,
  };
  const rig: IAutoMovieMotionHumanBody["poseResolution"] =
    source.poseResolution;
  const poseResolution: IAutoMovieMotionHumanBody["poseResolution"] =
    Object.create(rig);
  poseResolution.resolveMap = (
    pose: IAutoMoviePose,
  ): IAutoMovieResolvedBones => {
    ++counts.resolveMap;
    return rig.resolveMap(pose);
  };
  poseResolution.preparePose = (
    pose: IAutoMoviePose,
    requested,
  ) => {
    ++counts.preparePose;
    return rig.preparePose(pose, requested);
  };
  return { body: { ...source, poseResolution }, counts };
}

describe("prepareHumanArmSwingClearance", () => {
  test("reuses per-body stance baseline across preparations and invalidates on rig replacement", () => {
    const base: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const { body, counts }: ICountedBody = createCountedBody(base);

    prepareHumanArmSwingClearance(body, ["left", "right"]);
    const firstResolveMaps: number = counts.resolveMap;
    assert.ok(firstResolveMaps > 0);

    // Repeated preparation on the same unmodified body reuses the cached baseline.
    prepareHumanArmSwingClearance(body, ["left", "right"]);
    assert.equal(counts.resolveMap, firstResolveMaps);

    // Replacing a guarded method invalidates the cache.
    const origResolveMap = body.poseResolution.resolveMap;
    body.poseResolution.resolveMap = (
      pose: IAutoMoviePose,
    ): IAutoMovieResolvedBones => origResolveMap(pose);
    prepareHumanArmSwingClearance(body, ["left", "right"]);
    assert.ok(counts.resolveMap > firstResolveMaps);
  });

  test("skips preparePose and reuses posed bones on clear postures while preserving -0 and tangled clearance", () => {
    const base: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const { body, counts }: ICountedBody = createCountedBody(base);
    const cleared = prepareHumanArmSwingClearance(body, ["left", "right"]);
    const stand: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
      { x: 0, y: 0, z: 0 },
      0,
    );

    counts.resolveMap = 0;
    counts.preparePose = 0;
    const clearResult: IAutoMovieMotionHumanPosture = cleared.write(stand);
    // Clear standing pose runs zero preparePose calls and reuses bones across both arms.
    assert.equal(counts.preparePose, 0);
    assert.equal(counts.resolveMap, 1);
    assert.deepEqual(clearResult.joints.leftUpperArm, stand.joints.leftUpperArm);
    assert.deepEqual(clearResult.joints.rightUpperArm, stand.joints.rightUpperArm);

    // Negative zero abduction takes the guarded fallback and matches positive zero.
    const posZeroPosture: IAutoMovieMotionHumanPosture = {
      ...stand,
      joints: {
        ...stand.joints,
        leftUpperArm: [0, 0, 0],
      },
    };
    const negZeroPosture: IAutoMovieMotionHumanPosture = {
      ...stand,
      joints: {
        ...stand.joints,
        leftUpperArm: [0, -0, 0],
      },
    };
    const posZeroResult: IAutoMovieMotionHumanPosture =
      cleared.write(posZeroPosture);
    const negZeroResult: IAutoMovieMotionHumanPosture =
      cleared.write(negZeroPosture);
    assert.ok(
      Object.is(
        negZeroResult.joints.leftUpperArm![0],
        posZeroResult.joints.leftUpperArm![0],
      ) &&
        Object.is(
          negZeroResult.joints.leftUpperArm![1],
          posZeroResult.joints.leftUpperArm![1],
        ) &&
        Object.is(
          negZeroResult.joints.leftUpperArm![2],
          posZeroResult.joints.leftUpperArm![2],
        ),
    );

    // A tangled arm adducted into the trunk triggers room search and lifts abduction.
    const tangledPosture: IAutoMovieMotionHumanPosture = {
      ...stand,
      joints: {
        ...stand.joints,
        leftUpperArm: [25, -45, 0],
      },
    };
    counts.preparePose = 0;
    const lifted: IAutoMovieMotionHumanPosture = cleared.write(tangledPosture);
    assert.ok(counts.preparePose > 0);
    assert.ok(lifted.joints.leftUpperArm![1] > tangledPosture.joints.leftUpperArm![1]);

    // prepareHumanArmCarriage finds the exact same added abduction over multiple phases.
    const carriage = prepareHumanArmCarriage(body, ["left", "right"])(
      [0, 0.5],
      (t: number): IAutoMovieMotionHumanPosture =>
        t === 0 ? stand : tangledPosture,
    );
    assert.ok(
      Object.is(
        carriage.left,
        lifted.joints.leftUpperArm![1] - tangledPosture.joints.leftUpperArm![1],
      ),
    );
    assert.ok(Object.is(carriage.right, 0));
  });
});
