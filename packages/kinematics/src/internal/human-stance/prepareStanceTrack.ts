import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanJoints as Joints,
  IAutoMovieMotionHumanPartSupport as Support,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBearing } from "../human-support/IBearing";
import type { ISupportInput } from "../human-support/ISupportInput";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { supportPosture } from "../human-support/supportPosture";
import { supportSwing } from "../human-support/supportSwing";
import { supportWindows } from "../human-support/supportWindows";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IStanceKey } from "./IStanceKey";
import type { IStanceTask } from "./IStanceTask";
import { prepareStanceFit } from "./prepareStanceFit";
import { prepareStanceJoints } from "./prepareStanceJoints";
import { prepareStanceSpan } from "./prepareStanceSpan";

type Result = IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null>;

export function prepareStanceTrack(
  input: ISupportInput, props: Support<string>["props"], history: readonly Reader.IContact[],
): Result {
  const { row, rig, times, root, bones } = input;
  const { performer, action } = row;
  const start = row.interval.start;
  const fail = (kind: string, value: string | number, reason: string, where: string | number): Result =>
    motionFailure("motion.stanceSupport", kind, value, "simultaneously fitted material bearings",
      reason, ["props", "contacts", where]);
  const plan = supportWindows(input, props);
  if (!plan.success) return plan;
  const { bearings, boundaries } = plan.value;
  const profile = rig.segments ?? rig.profile;
  if (!profile?.segments.length || !(profile.mass > 0 && profile.mass <= Number.MAX_VALUE) ||
      profile.segments.some((s) => !bones[Index[s.bone]]))
    return fail("reference", performer, "Missing segment mass or carrier for static balance.", "balance");
  // A seated root need not be at floor level. Recover the supporting floor
  // of the preceding approach from the performed foot windows.
  const prior = history.findLast((c) => c.performer === performer && c.start < start &&
    (c.part === "leftFoot" || c.part === "rightFoot") && c.support.kind === "ground" && c.kind === "plant");
  const floor = prior?.support.kind === "ground" && row.entryBase !== "standing"
    ? prior.support.frame?.position.y ?? prior.support.height ?? 0 : root.position.y;
  const selected = new Set<Bone>();
  const world = Rigid.prepareCompose(root);
  const events = new Set(boundaries);
  const entry = new Map(input.joints.map((j) => [j.bone, j]));
  const keys = new Map<number, NonNullable<ReturnType<typeof supportPosture>>>();
  const rest = Sampling.prepareMinimumJerk();
  const apex = new Map<number, { from: IBearing; to: IBearing }[]>();
  const last = new Map<string, IBearing>();
  for (const [i, item] of bearings.entries()) {
    const site = rig.sites.get(item.site);
    if (!site || !bones[Index[site.bone]] || (item.part.endsWith("LowerLeg") && site.bone !== item.part))
      return fail("reference", item.site, "The measured surface is not on its articulated carrier.", i);
    for (let bone: Bone | null = site.bone; bone && bone !== "hips"; bone = rig.parents.get(bone) ?? null)
      selected.add(bone);
    if (item.part === "leftFoot" || item.part === "rightFoot") {
      const suffix = item.part === "leftFoot" ? "Left" : "Right";
      for (const name of ["heel" + suffix, "toe" + suffix])
        if (!rigSite(rig, bones, name)) return fail("reference", name, "Missing sole measurement.", i);
    }
    if (item.start === start) {
      const placed = world(rigSite(rig, bones, item.site)!);
      const previous = input.entry.find((c) => c.part === item.part && c.region === item.region);
      item.frame ??= { position: placed.position, rotation: Q.identity() };
      item.support ??= previous?.support ?? { kind: "ground", height: placed.position.y };
    }
    if (item.lift !== undefined) {
      const from = last.get(item.part);
      if (!from) return fail("support", item.site, "Missing step departure.", i);
      const instant = row.instants.find((a) => /^lift\d+$/.test(a.name) &&
        a.filmSecond > from.end && a.filmSecond < item.start)?.filmSecond;
      if (instant === undefined) return fail("timing", item.site, "The step has no placed apex.", i);
      const list = apex.get(instant) ?? [];
      list.push({ from, to: item });
      apex.set(instant, list);
      events.add(instant);
    }
    last.set(item.part, item);
  }
  for (const key of props.keys ?? []) {
    const second = times.get(key.time);
    const posture = supportPosture(key, entry, rig.parents);
    if (second === undefined || !posture || keys.has(second))
      return fail("reference", key.time, "A posture or its placed instant cannot be resolved.", key.time);
    for (const bone of Object.keys(posture.joints) as Bone[]) selected.add(bone);
    keys.set(second, posture);
    events.add(second);
  }
  const model = prepareStanceJoints(input, selected);
  const fit = prepareStanceFit(input, model, floor);
  const span = prepareStanceSpan(rig, root, model, fit, rest);
  const knots = [...events].sort((a, b) => a - b);
  const spans: ((second: number) => ITravelPose)[] = [];
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  const neutral: Joints.Angles = {};
  let previous: IStanceKey | undefined;
  for (const second of knots) {
    const held = bearings.filter((item) => item.start <= second && second <= item.end);
    const posture = keys.get(second);
    const heading = posture?.yaw ?? previous?.yaw ?? 0;
    const standing = second === input.end && props.ends === "standing" && held.every((b) => b.part.endsWith("Foot"));
    const preferred = model.angles(posture?.pitch ?? 0, posture?.roll ?? 0, posture?.joints ?? neutral, standing);
    const tasks: IStanceTask[] = held.map((bearing) => ({ bearing, target: bearing.frame }));
    for (const { from, to } of apex.get(second) ?? []) {
      if (!from.frame) return fail("support", from.site, "Missing step departure.", second);
      to.frame ??= from.frame;
      to.support ??= from.support;
      const swing = supportSwing(from.frame, to.frame, from.end, to.start, to.lift!, rest);
      if (!swing) return fail("range", to.site, "The step cannot clear its endpoints.", second);
      const mid = from.end + (to.start - from.end) / 2;
      tasks.push({ bearing: to, target: swing(mid).frame, moving: true });
    }
    if (!held.length) return fail("support", second, "No bearing at the support boundary.", second);
    const solved = fit(tasks, heading, preferred, previous?.x ?? preferred, second === start);
    if (!solved.accepted) {
      const name = row.instants.find((a) => a.filmSecond === second)?.name ?? second;
      if (solved.outside > 0 && solved.outside >= solved.miss)
        return fail("balance", solved.outside, "The fitted centre remains outside the support hull in metres.", name);
      return fail("reach", solved.miss, "The joint-limited fit misses " + solved.where +
        " in metres of position or equivalent normal displacement.", name);
    }
    for (const bearing of held) if (!bearing.frame) {
      const point = Rigid.preparePoint(solved.root)(rigSite(rig, solved.bones, bearing.site)!.position);
      bearing.frame = { position: { ...point, y: floor }, rotation: Q.identity() };
      bearing.support = { kind: "ground", height: floor };
    }
    const current: IStanceKey = { second, position: solved.root.position, yaw: heading, x: solved.x };
    if (previous) {
      const through = held.filter((b) => b.start < second).map((bearing) => ({ bearing, target: bearing.frame }));
      const curve = span(previous, current, through);
      if (!curve) return fail("support", second, "Unable to retain all common contact surfaces through the move.", second);
      spans.push(curve);
    }
    previous = current;
  }
  for (const item of bearings) {
    const { part, region, start: on, end } = item;
    const foot = part === "leftFoot" || part === "rightFoot";
    const inherited = on === start ? input.entry.find((c) => c.part === part && c.region === region) : undefined;
    contacts.push({ performer, action, part, region, start: on, end, support: item.support!, counterpart: null,
      kind: foot ? "plant" : part === "seat" ? "seat" : part === "back" ? "lie" : "bear",
      socket: foot ? (item.site.startsWith("ball") ? "ball" : item.site.startsWith("heel") ? "heel" : undefined) : undefined,
      load: inherited?.load });
    if (foot && on > start && on <= row.interval.end)
      footfalls.push({ performer, foot: part, filmSecond: on, point: item.frame!.position,
        id: JSON.stringify([performer, action, row.occurrence.path, row.occurrence.iterations, "support", part, on]),
        velocity: { x: 0, y: 0, z: 0 } });
  }
  function at(second: number, left: boolean): ITravelPose {
    let lo = 0, hi = spans.length;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (knots[mid]! < second || (!left && knots[mid] === second)) lo = mid;
      else hi = mid;
    }
    return spans[lo]!(second);
  }
  return { success: true, value: { contacts, footfalls, knots, at } };
}
