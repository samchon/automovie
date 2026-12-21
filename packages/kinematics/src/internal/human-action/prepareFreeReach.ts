import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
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
  function boundary(instant: Reader.IInstant, source = track, observed?: { point?: Frame["position"] }) {
    const actor = (source.freeArm?.base ?? base)(instant);
    if (!actor?.bones) return;
    const target = source.at(instant, actor);
    if (!target.success || !target.value) return;
    if (observed) observed.point = target.value.point;
    const pose = actor.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] };
    const solved = target.value.fitted;
    const result = fit(actor.root, solved?.pose ?? pose, solved?.bones ?? actor.bones, target.value, action);
    if (!result.success) return;
    if (observed && self) {
      const frames = new Map<string, Frame>();
      for (const { bone, index } of slots) {
        const item = result.value.bones[index];
        if (item) frames.set(bone, Rigid.bone(item));
      }
      const depth: number = self(frames, frames)?.depth ?? 0;
      if (!(depth <= Film.FILM_SELF - Film.FILM_REFINEMENT)) return;
    }
    return result.value.pose;
  }
  const entry = base({ filmSecond: start });
  const exit = release === end ? entry : base({ filmSecond: end, side: "left" });
  if (!entry || !exit) return;
  // Keep the spatial approach near contact. If the peak-speed midpoint
  // of the minimum-jerk trip cannot be fitted clear of the body, bisect
  // towards contact until the wrist endpoints agree to site tolerance.
  const side = limb === "leftArm" ? "left" : "right";
  function transition(rest: number, contact: number) {
    const seek = (filmSecond: number): Reader.IInstant => rest > contact
      ? { filmSecond, side: "left" } : { filmSecond };
    let outside: number = rest + (contact - rest) / 2;
    const rejected: { point?: Frame["position"] } = {};
    const accepted: { point?: Frame["position"] } = {};
    const firstTry = boundary(seek(outside), track, rejected);
    if (firstTry) return { time: outside, pose: firstTry };
    let time: number = contact;
    let pose = boundary(seek(time), track, accepted);
    if (!pose) return;
    let a = rejected.point;
    let b = accepted.point;
    while (a && b && V.distance(a, b) > Film.FILM_SITE) {
      const mid: number = outside + (time - outside) / 2;
      if (mid === time || mid === outside) break;
      const sample: { point?: Frame["position"] } = {};
      const trial = boundary(seek(mid), track, sample);
      if (trial) {
        time = mid;
        b = sample.point;
        pose = trial;
      } else {
        outside = mid;
        a = sample.point;
      }
    }
    return { time, pose };
  }
  let meet = arrival;
  let leave = release;
  let first: ReturnType<typeof boundary>;
  let lastPose: ReturnType<typeof boundary>;
  if (clasp) {
    const approach = transition(start, arrival);
    if (!approach || !(approach.time > start)) return;
    const withdrawal = transition(end, release);
    if (!withdrawal || !(withdrawal.time < end)) return;
    meet = approach.time;
    first = approach.pose;
    leave = withdrawal.time;
    lastPose = withdrawal.pose;
  } else {
    if (!(meet > start)) return;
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
