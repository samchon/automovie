import { AutoMovieEngineBoneIndex, AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieResolvedBones } from "@automovie/interface";

import { motionHumanBody } from "../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { prepareNearestRegion } from "./prepareNearestRegion";
import { regionFrames } from "./regionFrames";

const body = motionHumanBody("m-average");
const frames = regionFrames(body);
const bones: IAutoMovieResolvedBones = preparePoseBones(body)(
  prepareResolveHumanPosture(body)(prepareStandPosture(body)({ x: 1, y: 0, z: -2 }, 40)).pose,
);

test("names the region whose own surface point is the given point, or an earlier one there", () => {
  const nearest = prepareNearestRegion(frames);
  for (const [region, frame] of frames) {
    const point = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
      bones[AutoMovieEngineBoneIndex[frame.bone]]!,
    );
    const found = nearest(bones, point)!;
    if (found === region) continue;
    // A tie keeps the first region in entry order at the same point.
    const [, other] = frames.find(([name]) => name === found)!;
    const at = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(other)(
      bones[AutoMovieEngineBoneIndex[other.bone]]!,
    );
    assert.ok(Math.hypot(at.x - point.x, at.y - point.y, at.z - point.z) === 0, region);
    assert.ok(frames.findIndex(([name]) => name === found) < frames.findIndex(([name]) => name === region), region);
  }
});

test("skips regions whose bone is not resolved, and names none without bones", () => {
  const nearest = prepareNearestRegion(frames);
  assert.equal(nearest([] as unknown as IAutoMovieResolvedBones, { x: 0, y: 1, z: 0 }), undefined);
  const [, frame] = frames[0]!;
  const index: number = AutoMovieEngineBoneIndex[frame.bone];
  const only: IAutoMovieResolvedBones = bones.map((bone, i) => (i === index ? bone : undefined)) as IAutoMovieResolvedBones;
  const found = nearest(only, { x: 9, y: 9, z: 9 });
  assert.equal(frames.find(([name]) => name === found)![1].bone, frame.bone);
});
