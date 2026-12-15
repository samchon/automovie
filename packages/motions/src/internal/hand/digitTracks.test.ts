import { nclose } from "@automovie/config";
import { AutoMovieCoreKinematics, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWork,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanHandFrame } from "../../index";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IDigitKey } from "./IDigitKey";
import { digitTracks } from "./digitTracks";

test("fits each key's digits once and keys one track per digit bone at the fitted angles", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const work: IAutoMovieMotionHumanWork[] = [];
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}),
    work: (done: IAutoMovieMotionHumanWork): void => {
      work.push(done);
    },
  };
  const tip = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "indexTip")(
    context.entry.pose,
  );
  // The tip where it rests, a centimetre along its pad's normal, and back.
  const at = (point: IAutoMovieVector3): IDigitKey["digits"] => ({
    rightIndex: { point, surface: "tip" },
  });
  const pressed: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(tip.point, tip.normal, -0.01);
  const keys: readonly IDigitKey[] = [
    { time: 0.2, digits: at(tip.point) },
    { time: 0.6, digits: at(pressed) },
    { time: 1, digits: at(tip.point) },
  ];
  const audited: { key: IDigitKey; pose: IAutoMoviePose }[] = [];
  const tracks = digitTracks(context, keys, "unit", (key: IDigitKey, pose: IAutoMoviePose): void => {
    audited.push({ key, pose });
  });
  assert.deepEqual(work, keys.map(() => ({ kind: "fit", operation: "fitHumanDigits", command: "unit" })));
  assert.deepEqual(audited.map(({ key }) => key), keys);
  // A digit named at every key keys each of its bones once.
  const bones = AutoMovieCoreKinematics.humanoidDigitBones("rightIndex");
  assert.deepEqual(tracks.map((track) => track.bone), bones);
  for (const track of tracks) {
    assert.ok(nclose(track.start, 0.2) && nclose(track.end, 1));
    const read = prepareReadPreparedVector(track.angles);
    for (const { key, pose } of audited) {
      const joint: IAutoMovieJointPose | undefined = pose.joints.find(
        (candidate: IAutoMovieJointPose): boolean => candidate.bone === track.bone,
      );
      const angles: IAutoMovieVector3 = read(key.time);
      assert.ok(nclose(angles.x, joint?.flexion ?? 0, 1e-9));
      assert.ok(nclose(angles.y, joint?.abduction ?? 0, 1e-9));
      assert.ok(nclose(angles.z, joint?.twist ?? 0, 1e-9));
    }
  }
  // Pressing moves the digit, so the middle key differs from its ends.
  assert.ok(tracks.some((track): boolean => {
    const read = prepareReadPreparedVector(track.angles);
    return AutoMovieCoreVector3.distance(read(0.6), read(0.2)) > 1e-6;
  }));
  // Preparing the same keys again fits them again to the same tracks.
  work.length = 0;
  const again = digitTracks(context, keys, "unit");
  assert.equal(work.length, keys.length);
  assert.deepEqual(again.map((track) => track.bone), bones);
  for (const [index, track] of again.entries()) {
    const read = prepareReadPreparedVector(track.angles);
    const first = prepareReadPreparedVector(tracks[index]!.angles);
    for (const time of [0.2, 0.4, 0.6, 1])
      assert.ok(AutoMovieCoreVector3.distance(read(time), first(time)) < 1e-9);
  }
});
