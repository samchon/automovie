import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmObstacles } from "../arm-clearance/HumanArmClearance";
import { readHumanArmObstacleBones } from "../arm-clearance/obstacles/readHumanArmObstacleBones";
import { prepareHumanArmOvershoot } from "../arm-trajectory/kinematics/prepareHumanArmOvershoot";
import type { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../prepared-tracks/prepareHumanLimbTrackResult";
import { HUMAN_MEETING_LINK_COMMAND } from "./HUMAN_MEETING_LINK_COMMAND";
import type { IHumanMeetingLinkHand } from "./IHumanMeetingLinkHand";
import type { IHumanMeetingLinkKey } from "./IHumanMeetingLinkKey";
import { prepareMeetingContactPivot } from "./prepareMeetingContactPivot";

/**
 * Inspect the displayed hold between events. A clamped joint can move the
 * surface even when the requested curve puts its socket exactly on the site.
 * Correct only damaged intervals against the original movement, keeping the
 * admitted event times and compiling ordinary curves for random access.
 */
export function refineMeetingLinkHand(
  context: IAutoMovieMotionHumanActionContext,
  hand: IHumanMeetingLinkHand,
  site: number,
  assemble: ReturnType<typeof prepareAssembleHumanPosture>,
  initial: IAutoMovieMotionHumanPreparedLimb,
  keys: readonly IHumanMeetingLinkKey[],
  sample: (time: number) => Sample | undefined,
  reach: number,
  touch: number,
  maximum: number,
): Result {
  const { body } = context;
  const { side } = hand.effector;
  const upper = `${side}UpperArm` as const;
  const lower = `${side}LowerArm` as const;
  const wrist: number = AutoMovieCoreBoneIndex[hand.bone];
  const elbow: number = AutoMovieCoreBoneIndex[lower];
  const obstacles = prepareHumanArmObstacles(body, []);
  const room = prepareHumanArmOvershoot(body, side);
  const read = preparePoseBones(body, [
    ...new Set([...readHumanArmObstacleBones(), upper, lower, hand.bone]),
  ]);
  const original = prepareLayPreparedLimb(body, { ...initial, source: 0 });
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const first: number = keys[0]!.time;
  const last: number = keys[keys.length - 1]!.time;
  let seed: ReturnType<typeof prepareReadHumanLimbSeed> | undefined;
  let repair: ReturnType<typeof prepareMeetingContactPivot> | undefined;
  const visited = new Map<number, readonly number[]>();

  function displayed(row: Sample, lay: typeof original): IAutoMoviePose {
    const input: IAutoMovieMotionFrameSample = {
      transform: row.frames[site]!,
      velocity: zero,
      angularVelocity: zero,
      acceleration: zero,
    };
    return assemble(lay(row.time, [input], row.posture)).pose;
  }

  function key(row: Sample, adjust: boolean): IHumanLimbKey | undefined {
    const frame: IAutoMovieRigidTransform = row.frames[site]!;
    let pose: IAutoMoviePose = displayed(row, original);
    let bones: IAutoMovieResolvedBones = read(pose);
    const mid = bones[elbow]!.worldPosition;
    if (
      adjust ||
      room(obstacles(bones), undefined, mid)(mid, bones[wrist]!.worldPosition) > 0
    ) {
      repair ??= prepareMeetingContactPivot(body, hand, touch, reach);
      const fixed = obstacles(bones);
      const placed = repair(pose, bones, frame.position, (joint, end) =>
        room(fixed, undefined, joint)(joint, end) === 0);
      if (!placed) return undefined;
      pose = placed;
      bones = read(pose);
    }
    seed ??= prepareReadHumanLimbSeed(body, initial.limb);
    const fitted = seed(pose);
    if (!fitted) return undefined;
    const world = bones[wrist]!;
    const rotation = AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreQuaternion.inverse(frame.rotation),
      world.worldRotation,
    );
    const point = AutoMovieCoreRigidTransform.prepareLocalPoint(frame)(
      world.worldPosition,
    );
    return {
      type: row.time === first || row.time === last ? "stop" : "pass",
      time: row.time,
      pose,
      frame,
      goal: { rotation, point, bend: zero },
      fitted: { ...fitted, wrist: { position: point, rotation } },
    };
  }

  function failed(time: number): Result {
    return refuseHumanMotion({
      kind: "reach",
      axis: hand.axis,
      value: time,
      reason: `the displayed ${side} arm cannot retain the partner contact and clear the body at ${time} s`,
      fix: "move the receiving region or turn the holding hand at entry",
    }, context.offset + time);
  }

  let track: IAutoMovieMotionHumanPreparedLimb = initial;
  let source: readonly (IHumanMeetingLinkKey | IHumanLimbKey)[] = keys;
  for (let pass: number = 0;; ++pass) {
    const lay = pass === 0
      ? original
      : prepareLayPreparedLimb(body, { ...track, source: 0 });
    const additions = new Map<number, Sample>();
    for (let i: number = 0; i + 1 < source.length; ++i) {
      const start: number = source[i]!.time;
      const end: number = source[i + 1]!.time;
      // Changing a neighbour can change tangents beyond the split. Check
      // the actual encoded segments before reusing any accepted interval.
      const fingerprint: number[] = [end];
      for (
        const curve of
        [track.position, track.rotation, track.twist, track.swivel]
      ) {
        const width: number = Math.min(curve.width, 3) * (curve.degree + 1);
        fingerprint.push(curve.degree);
        for (let k: number = i * width; k < (i + 1) * width; ++k)
          fingerprint.push(curve.coefficients[k]!);
        if (curve.origins)
          for (let k: number = i * 4; k < (i + 1) * 4; ++k)
            fingerprint.push(curve.origins[k]!);
      }
      const prior = visited.get(start);
      if (prior?.length === fingerprint.length &&
          fingerprint.every((value, k) => Object.is(value, prior[k]))) continue;
      // Reserve half the position budget for the gaps between the four
      // quarter-cell centres. An obstructed arm takes priority over drift.
      let miss: number = AutoMovieCoreFilmTolerance.REFINEMENT / 2;
      let blocked: number = 0;
      let split: Sample | undefined;
      for (const fraction of [0.125, 0.375, 0.625, 0.875]) {
        const time: number = start + (end - start) * fraction;
        const row = sample(time);
        if (row === undefined) return failed(time);
        const shown = read(displayed(row, lay));
        const mid = shown[elbow]!.worldPosition;
        const endBone = shown[wrist]!;
        const depth = room(obstacles(shown), undefined, mid)(
          mid,
          endBone.worldPosition,
        );
        if (depth > blocked) {
          blocked = depth;
          split = row;
        }
        if (blocked > 0) continue;
        const point = AutoMovieCoreRigidTransform.preparePoint(
          AutoMovieCoreRigidTransform.bone(endBone),
        )(hand.local);
        const gap = AutoMovieCoreVector3.distance(
          point,
          row.frames[site]!.position,
        );
        if (gap > miss) {
          miss = gap;
          split = row;
        }
      }
      if (split === undefined) visited.set(start, fingerprint);
      else {
        if (pass >= maximum || split.time <= start || split.time >= end)
          return failed(split.time);
        additions.set(start, split);
      }
    }
    if (additions.size === 0) return { success: true, value: track };
    const next: IHumanLimbKey[] = [];
    for (const prior of source) {
      const base = "frames" in prior ? key(prior, false) : prior;
      if (base === undefined) return failed(prior.time);
      next.push(base);
      const row = additions.get(prior.time);
      if (row === undefined) continue;
      const inserted = key(row, true);
      if (!inserted) return failed(row.time);
      next.push(inserted);
    }
    source = next;
    const prepared: Result = prepareHumanLimbTrackResult({
      start: first,
      end: initial.end,
      body,
      limb: initial.limb,
      input: hand.input,
      pivot: hand.local,
      keys: next,
      command: HUMAN_MEETING_LINK_COMMAND,
    });
    if (!prepared.success) return prepared;
    track = prepared.value;
  }
}
type Sample = Pick<IHumanMeetingLinkKey, "time" | "posture" | "frames">;

type Result = IAutoMovieResult<IAutoMovieMotionHumanPreparedLimb, IAutoMovieMotionError, null>;
