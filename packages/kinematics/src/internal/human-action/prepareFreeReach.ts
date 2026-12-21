import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IRig } from "../performance/retainedRigs";
import { prepareArmPath } from "./prepareArmPath";
import type { prepareLimbFit } from "./prepareLimbFit";

/** A straight resting arm has no unique elbow plane. Leave it in joint space. */
export function prepareFreeReach(
  track: IGoalTrack,
  rig: IRig,
  fit: NonNullable<ReturnType<typeof prepareLimbFit>>,
  guard?: IGoalTrack,
) {
  const { freeArm, start, end, limb, action } = track;
  const { skeleton, resolve } = rig;
  if (!freeArm || !rig.human || !skeleton || !resolve || (limb !== "leftArm" && limb !== "rightArm")) return;
  const { arrival, release, base, clasp } = freeArm;
  const skeletonId = skeleton.id;
  const geometry = clasp && (rig.geometry ?? rig.segments ?? rig.profile);
  const self = geometry ? preparePairs(geometry, null) : undefined;
  const slots = geometry ? geometry.segments.filter((item) => item.shapes.length)
    .map(({ bone }) => ({ bone, index: Index[bone as AutoMovieHumanoidBone] })) : [];
  function boundary(instant: Reader.IInstant, source = track, check = false) {
    const actor = (source.freeArm?.base ?? base)(instant);
    if (!actor?.bones) return;
    const target = source.at(instant, actor);
    if (!target.success || !target.value) return;
    const pose = actor.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] };
    const solved = target.value.fitted;
    const result = fit(actor.root, solved?.pose ?? pose, solved?.bones ?? actor.bones, target.value, action);
    if (!result.success) return;
    if (check && self) {
      const frames = new Map<string, Frame>();
      for (const { bone, index } of slots) {
        const item = result.value.bones[index];
        if (item) frames.set(bone, Rigid.bone(item));
      }
      const depth: number = self(frames, frames)?.depth ?? 0;
      if (depth <= Film.FILM_SELF - Film.FILM_REFINEMENT) {
        // Clear of self-contact.
      } else return;
    }
    return result.value.pose;
  }
  const entry = base({ filmSecond: start });
  const exit = release === end ? entry : base({ filmSecond: end, side: "left" });
  if (!entry || !exit) return;
  // A grazing spatial handoff can still sweep the elbow through the torso
  // on its way there. Find the earliest clearance-verified handoff on the
  // second half of the approach/withdrawal, checking both the handoff point
  // and its midpoint toward contact so the spatial segment stays clear.
  const side = limb === "leftArm" ? "left" : "right";
  function transition(rest: number, contact: number) {
    const seek = (filmSecond: number): Reader.IInstant => rest > contact
      ? { filmSecond, side: "left" } : { filmSecond };
    const span = Math.abs(contact - rest);
    const clearAt = (time: number) => {
      const pose = boundary(seek(time), track, true);
      if (!pose) return undefined;
      if (self && Math.abs(contact - time) > Film.FILM_REFINEMENT) {
        const midPose = boundary(seek((time + contact) / 2), track, true);
        if (!midPose) return undefined;
      }
      return pose;
    };
    const mid = rest + (contact - rest) / 2;
    const midPose = clearAt(mid);
    if (midPose) return { time: mid, pose: midPose };
    // Bisect from midpoint toward contact to locate the earliest clear spatial handoff.
    const joined = boundary(seek(contact));
    if (!joined) return undefined;
    if (span <= Film.FILM_REFINEMENT) return { time: contact, pose: joined };
    let blocked = mid;
    let clear = contact;
    let bestPose = joined;
    for (let iter = 0; iter < 8 && Math.abs(clear - blocked) > Film.FILM_REFINEMENT; ++iter) {
      const trial = (blocked + clear) / 2;
      const pose = clearAt(trial);
      if (pose) {
        clear = trial;
        bestPose = pose;
      } else blocked = trial;
    }
    return { time: clear, pose: bestPose };
  }
  let meet = arrival;
  let leave = release;
  let first: ReturnType<typeof boundary>;
  let lastPose: ReturnType<typeof boundary>;
  if (clasp) {
    const approach = transition(start, arrival);
    if (!approach || approach.time <= start) return;
    const withdrawal = transition(end, release);
    if (!withdrawal || withdrawal.time >= end) return;
    meet = approach.time;
    first = approach.pose;
    leave = withdrawal.time;
    lastPose = withdrawal.pose;
  } else {
    if (meet <= start) return;
    first = boundary({ filmSecond: meet });
    if (!first) return;
  }
  const unwind = track.held !== undefined;
  const held = guard && boundary({ filmSecond: start, side: "left" }, guard);
  const enter = prepareArmPath(side, resolve, start, meet, held ?? entry.motion?.pose, first, undefined, unwind, freeArm.collar, freeArm.thumb, freeArm.digits);
  const spans = [enter];
  const stages = freeArm.stages ?? [{ start: meet, end: leave }];
  let pose = first;
  for (const [index, stage] of stages.entries()) {
    const next = stages[index + 1];
    const until = next?.start ?? end;
    if (stage.end === until) continue;
    const last = stage.start === stage.end ? pose : (stage.end === leave ? lastPose : undefined)
      ?? boundary({ filmSecond: stage.end, side: "left" });
    const to = next ? boundary({ filmSecond: until }) : held ?? exit.motion?.pose;
    // Preserve the requested path and its diagnostic for any inadmissible key.
    if (!last || (next && !to)) return;
    spans.push(prepareArmPath(side, resolve, stage.end, until, last, to, undefined, unwind, freeArm.collar, freeArm.thumb, freeArm.digits));
    if (to) pose = to;
  }
  const read = (time: number) => spans.find((span) =>
    (span.start < time || span.start === start) && (time < span.end || (release < end && span.end === end)));
  return Object.assign(read, { spans: freeArm.fixed ? spans : undefined });
}
