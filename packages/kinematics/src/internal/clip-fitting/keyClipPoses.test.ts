import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { createChain } from "../test/clip-fitting/createChain";
import { measureArmMiss } from "../test/clip-fitting/measureArmMiss";
import { readArmKeys } from "../test/clip-fitting/readArmKeys";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import type { IClipKeys } from "./IClipKeys";
import type { IClipPose } from "./IClipPose";
import { keyClipPoses } from "./keyClipPoses";
import { sweepClipPose } from "./sweepClipPose";

const TIMES: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];

/** A difference that only the two middle samples have. Its rates at both ends of the recording are 0. */
const bumpAt = (time: number): number => (time === 3 || time === 4 ? 1 : 0);

const armOf = (range: { readonly least: number; readonly most: number } | null, couplings?: IAutoMovieRig["couplings"]) =>
  acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    ...createChain([1, 1], () => ({
      type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range, rest: 0 }],
    })),
    ...(couplings === undefined ? {} : { couplings }),
  } }));

const poseOf = (root: number, shoulder: number, elbow: number): IClipPose => {
  const half: number = (root * Math.PI) / 360;
  return { root: Float64Array.of(0, 0, 0, 0, 0, Math.sin(half), Math.cos(half)), values: Float64Array.of(shoulder, elbow) };
};

/** Choose the keys, and measure the farthest that the cubics through some of the samples lie from those through all of them. */
function choose(
  rig: ReturnType<typeof armOf>,
  poses: readonly IClipPose[],
  tolerance: { readonly distance: number; readonly angle: number },
  law?: (elbow: number) => number,
) {
  let sweeps: number = 0;
  const keys: IClipKeys = keyClipPoses(
    {
      body: "arm", from: atMoment("start"), rig, tolerance: { ...tolerance, time: 0.001 },
      links: [{ id: "base", parent: null, rest: { translation: TRIAL_ORIGIN.position, rotation: AutoMovieGeometryQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } } }],
      clip: { id: "arm", name: null, duration: TIMES.at(-1)!, loop: "none", tracks: [] },
      map: {
        place: { in: { type: "world" }, root: TRIAL_ORIGIN, turn: AutoMovieGeometryQuaternion.identity() },
        pairs: [], chains: [], slides: [], channels: [], ends: [], contacts: [], scale: 1, pace: 1,
      },
    },
    TIMES.map((time) => ({
      time, jumps: false, places: new Float64Array(3), turns: Float64Array.of(0, 0, 0, 1),
      mirrors: new Float64Array(1), numbers: new Float64Array(),
    })),
    poses,
    (index) => sweepClipPose(rig, poses[index]!),
    (pose) => { ++sweeps; return sweepClipPose(rig, pose); },
    [0, TIMES.length - 1],
  );
  const recorded = readArmKeys(TIMES, { ...keys, kept: TIMES.map((_, i) => i) }, law);
  const missOf = (kept: readonly number[], steps: number): ReturnType<typeof measureArmMiss> => {
    const read = readArmKeys(TIMES, { ...keys, kept }, law);
    const misses = Array.from({ length: 7 * steps + 1 }, (_, i) => measureArmMiss(read(i / steps), recorded(i / steps)));
    return { distance: Math.max(...misses.map((one) => one.distance)), angle: Math.max(...misses.map((one) => one.angle)) };
  };
  return { keys, sweeps, missOf };
}

describe("Clip keys whose error is greatest between the samples", (): void => {
  /** Metres that a point 1 m away moves by half a degree. */
  const shift: number = Math.PI / 360;

  test.each(["shoulder", "root"] as const)("an elbow that stretches between two samples lengthens the arm of a %s that is off", (part): void => {
    const rig = armOf(null);
    // The elbow turns by half a round between the samples 3 and 4. It is square at both, and straight midway.
    const poses = TIMES.map((time) =>
      poseOf(part === "root" ? 0.5 * bumpAt(time) : 0, part === "root" ? 0 : 0.5 * bumpAt(time), 180 * (time - 3.5)));
    const tight = choose(rig, poses, { distance: 1.8 * shift, angle: 5 });

    // The tip is off by sqrt(2) shifts at the samples. Midway the turn is off by 1.125 times as much, at an arm of 2 m.
    assert.ok(tight.missOf([0, 7], 1).distance < 1.42 * shift);
    assert.ok(tight.missOf([0, 7], 512).distance > 2.24 * shift);
    assert.ok(tight.keys.kept.length > 2, tight.keys.kept.join());
    assert.ok(tight.missOf(tight.keys.kept, 512).distance <= 1.8 * shift);

    // The greatest control is 7/6 of the turn, so the lever arms alone admit 7/3 shifts and place nothing.
    const wide = choose(rig, poses, { distance: 2.4 * shift, angle: 5 });
    assert.deepEqual(wide.keys.kept, [0, 7]);
    assert.equal(wide.sweeps, 0);
  });

  test("a joint whose law is steep only between two samples keeps their keys", (): void => {
    // The shoulder stands still but for 5 degrees with each one of the elbow from 9 to 11 degrees.
    const law = (elbow: number): number => 5 * Math.min(2, Math.max(0, elbow - 9));
    const rig = armOf({ least: -90, most: 90 }, [{
      type: "table", id: "lifts", leader: { of: "part-1" }, follower: { of: "part-0" },
      rows: [{ leader: -90, follower: 0 }, { leader: 9, follower: 0 }, { leader: 11, follower: 10 }, { leader: 90, follower: 10 }],
    }]);
    const poses = TIMES.map((time) => {
      const elbow: number = 20 * (time - 3) + 0.2 * bumpAt(time);
      return poseOf(0, law(elbow), elbow);
    });
    const { keys, missOf } = choose(rig, poses, { distance: 0.05, angle: 0.5 }, law);

    // At the samples only the elbow is off, by 0.2 degrees. Midway the shoulder is off by five times 0.225 more.
    assert.ok(missOf([0, 7], 1).angle < 0.21);
    assert.ok(missOf([0, 7], 512).angle > 1);
    assert.ok(keys.kept.length > 2, keys.kept.join());
    assert.ok(missOf(keys.kept, 512).angle <= 0.5);
  });
});
