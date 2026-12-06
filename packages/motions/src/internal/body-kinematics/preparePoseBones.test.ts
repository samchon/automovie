import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePoseBones } from "./preparePoseBones";

test("binds one bone demand and reuses it across repeated and reverse pose reads", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rig: IAutoMovieSkeletonPoseResolution.IRig = body.poseResolution;
  const prepared: AutoMovieHumanoidBone[][] = [];
  const requested: AutoMovieHumanoidBone[] = ["head"];
  const observedBody: IAutoMovieMotionHumanBody = {
    ...body,
    poseResolution: {
      ...rig,
      prepareBones(names: readonly AutoMovieHumanoidBone[]): IAutoMovieSkeletonPoseResolution.IBoneDemand {
        prepared.push([...names]);
        return rig.prepareBones(names);
      },
    },
  };
  const bones = preparePoseBones(observedBody, requested);
  assert.deepEqual(prepared, [["head"]]);
  const other = preparePoseBones(observedBody, ["head"]);
  const bindingsBeforeReads: number = prepared.length;
  requested[0] = "leftHand";
  const pose = (x: number): IAutoMoviePose => ({
    skeleton: body.skeleton.id,
    root: {
      translation: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    joints: [],
  });
  const first = bones(pose(0));
  const baseline = first[AutoMovieEngineBoneIndex.head]!.worldPosition.x;
  for (const [x, otherX] of [[4, 11], [-2, 6], [3, -7], [4, 6], [0, 11]] as const) {
    const result = bones(pose(x));
    const second = other(pose(otherX));
    assert.deepEqual(result.flatMap((bone) => bone === undefined ? [] : [bone.bone]), ["head"]);
    assert.ok(Math.abs(result[AutoMovieEngineBoneIndex.head]!.worldPosition.x - baseline - x) < 1e-12);
    assert.ok(Math.abs(second[AutoMovieEngineBoneIndex.head]!.worldPosition.x - baseline - otherX) < 1e-12);
  }
  assert.equal(first[AutoMovieEngineBoneIndex.head]!.worldPosition.x, baseline);
  assert.equal(prepared.length, bindingsBeforeReads);
});
