import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { rigSite } from "../performance/retainedRigs";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IGripWindow } from "./IGripWindow";
import type { IHold } from "./IHold";
import { heldFrame } from "./heldFrame";
import { gripFrame } from "./gripFrame";
import { gripFreedom } from "./gripFreedom";
import { gripMount } from "./gripMount";
import { bearingHandle } from "./bearingHandle";
import { prepareApproach } from "./prepareApproach";
import { prepareHeldStages } from "./prepareHeldStages";
import { prepareHoldPath } from "./prepareHoldPath";
import { prepareRigidPath } from "./prepareRigidPath";
import { selectGrip } from "./selectGrip";
import { stagedSpans } from "./stagedSpans";

export function prepareGrasp(
  context: ICustodyAction,
  request: Extract<IHumanAction.Part, { type: "gripOn" }>["props"],
  held: IHold | undefined,
  rest: Frame | undefined,
  custody: Reader.ICustody[],
  contacts: Reader.IContact[],
  terminal: number,
): IAutoMovieResult<IHold | null, IAutoMovieCompilerFinding, null> {
  const { row, times, props, rigs, arms, base } = context;
  const { target, side, stages, release, back } = request;
  const { performer, action } = row;
  if (target.type !== "site" || target.entity === undefined)
    return motionFailure("motion.custody", "service", target.type,
      "a rigid prop site", "The grip needs a body or material contact solve.");
  const prop: string = target.entity;
  const live = request.take === false && !props.declarations.some((item) => item.id === prop);
  const raw = live ? props.carrier?.(prop, target.site, { filmSecond: row.entry })
    : props.sites.get(prop)?.get(target.site);
  if (!raw) return motionFailure("motion.custody", "affordance", target.site,
    "an oriented grip on " + prop, "The prop has no measured handle.", ["target", "site"]);
  if (request.take && release !== undefined) return motionFailure("motion.custody", "parameter", prop,
    "a take without a release", "Only a custody command can end a taken grip.", ["take"]);
  const site = props.participants?.get(prop)?.affordances?.find((s) => s.id === target.site);
  const lowering = request.recourse?.length === 1 && request.recourse[0] === "lower" &&
    !live && !held && !request.take && !stages?.length && release !== undefined && back !== undefined;
  const compatibleGrip = !request.grip || request.grip === site?.grip ||
    ((request.grip === "precision" || request.grip === "power" || request.grip === "hook" || request.grip === "lateral") &&
      (site?.grip === undefined || site.grip === "power" || site.grip === "precision" || site.grip === "hook" || site.grip === "lateral"));
  if (target.along || (request.along !== undefined && request.along !== 0.5) || request.offset ||
      (request.use && (!request.take || held || context.bearing === prop)) ||
      request.elbow || request.digits || request.beneath || (request.recourse?.length && !lowering) ||
      (request.carrierRecourse?.length && context.bearing === prop) || request.arrive === "moving" || request.place ||
      (request.freedom && request.freedom.type !== "fixed") || !compatibleGrip)
    return motionFailure("motion.custody", "service", prop,
      "a rigid grip at the measured centre", "The grip needs an additional grasp or motion law.");
  const start = request.start === undefined ? row.entry : times.get(request.start);
  const time = times.get(request.time);
  const end = release === undefined ? terminal : times.get(release);
  const returned = back === undefined ? end : times.get(back);
  if (start === undefined || time === undefined || end === undefined || returned === undefined ||
      start < row.interval.start || start >= time || time > row.interval.end || time > end ||
      end > returned || (back !== undefined && (release === undefined || returned <= end)) ||
      (release !== undefined && returned > row.interval.end))
    return motionFailure("motion.custody", "timing", request.time,
      "an ordered approach, grip and opening", "The grip window cannot be bound.");
  if (held && (held.performer !== performer || held.grips.some((g) => g.side === side || g.site === target.site) ||
      (held.paths.at(-1)?.stop ?? held.grips[0]!.start) > time))
    return motionFailure("motion.custody", "conflict", prop,
      "a free hand and a distinct handle", "This grip conflicts with an existing hold.");
  const socket = side === "left" ? "gripLeft" : "gripRight";
  const rig = rigs.get(performer);
  const grip = rig?.sites.get(socket);
  if (!rig || !grip || grip.bone !== side + "Hand") return motionFailure("motion.custody", "reference", socket,
    "a measured socket on the named hand", "The hand has no registered grip frame.", ["side"]);
  const bar = context.bearing === prop && rig.human ? site : undefined;
  let handle: Frame = raw;
  const course = props.bearingCourses?.get(row);
  if (course?.prop === prop && course.handle) handle = course.handle;
  else if (bar?.kind === "handle" && bar.symmetry === "round") {
    const palm = rigs.get(performer)?.sites.get(side === "left" ? "palmLeft" : "palmRight");
    const diameter = bar.aperture;
    if (!palm || palm.bone !== grip.bone || diameter === undefined || diameter <= 0)
      return motionFailure("motion.custody", "affordance", target.site,
        "a palm and a measured round support", "The tangent grip lacks a surface or diameter.");
    handle = bearingHandle(raw, palm.frame, grip.frame, diameter).socket;
  }
  const owner = base(performer, { filmSecond: time });
  if (!owner) return motionFailure("motion.custody", "reference", performer,
    "the posed performer at closure", "The approach has no measured end posture.");
  const entry = held ? heldFrame(held, owner, time, rigs) : rest;
  if (!entry) return motionFailure("motion.custody", "reference", prop,
    "a measured placement at closure", "The prop has no available grip target.");
  const drive = props.drives?.has(prop) && site?.rides ? props.drives : undefined;
  if (drive && (held || request.take !== false)) return motionFailure("motion.custody", "service", prop,
    "a driven contact without transport", "The moving handle needs its own attachment law.");
  // A handle that something else guides, or whose hold the author fixed, takes the hand as it stands.
  const open: boolean = !live && !drive && !bar && !request.freedom && handle === raw;
  const opposed = open && request.take && site?.kind === "handle" && site.symmetry === "none" ? target.site : undefined;
  const prepared = prepareHeldStages(context, owner, prop, entry, time, stages, opposed);
  if (!prepared.success) return prepared;
  const following: boolean = held !== undefined && !stages?.length && (release !== undefined
    ? request.take !== true : request.take === false && held.paths.every((p) => p.stop <= start));
  let free: IGripWindow["free"];
  if (open) {
    const keys: IFrameKey[] = [...prepared.value];
    if (following && end > time) {
      const later = base(performer, { filmSecond: end, side: "left" });
      const pose = later && heldFrame(held!, later, end, rigs);
      if (pose) keys.push({ time: end, pose });
    }
    const choice = selectGrip({ context, rig, owner, side, prop, site: target.site, handle: raw, keys,
      middle: request.along !== undefined, use: request.use });
    if (!choice.success) return choice;
    handle = choice.value.local;
    free = choice.value.free;
  }
  const rowing = live && context.rowing?.hull === prop ? context.rowing : undefined;
  const bars = live && context.handlebars?.id === prop ? context.handlebars : undefined;
  // An overhand scull grip points the fingers down, with the hand's
  // transverse axis along the loom. The oarlock carries both axes.
  const grasp = bars ? Q.multiply(bars.overhand(side), grip.frame.rotation) : rowing && Q.multiply(Q.multiply(
    Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(side === "left" ? 90 : -90),
    Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-90)), grip.frame.rotation);
  const carried = (instant: Reader.IInstant): Frame | undefined => {
    const frame = props.carrier?.(prop, target.site, instant);
    return frame && grasp ? { position: frame.position, rotation: Q.multiply(frame.rotation, grasp) } : frame;
  };
  const atHandle = (instant: Reader.IInstant) => live ? carried(instant)
    : drive ? drive.at(prop, target.site, instant, entry)
    : Rigid.prepareCompose(entry)(handle);
  const targetFrame = atHandle({ filmSecond: time });
  if (!targetFrame) return motionFailure("motion.custody", "reference", target.site,
    "the handle at closure", "A driven handle has no frame.");
  const taken: IGripWindow = { side, site: target.site, local: handle, free, start: time, end,
    ...(following && release === undefined ? { supporting: true } : {}) };
  const { share } = Sampling.prepareMinimumJerk();
  /** How much of the way back to rest a hand that has let go has left. */
  const left = (t: number): number => 1 - share((t - end) / (returned - end));
  // A supporting grip follows the hand already moving the prop. One that is
  // released again blends in from entry and back to rest without taking custody.
  if (following && held) {
    const opening = base(performer, { filmSecond: start });
    const from = opening && gripFrame(rigs, opening, side);
    if (!from) return motionFailure("motion.custody", "reference", side,
      "a measured opening grip", "The supporting hand has no entry pose.");
    const exitOwner = back !== undefined ? base(performer, { filmSecond: returned, side: "left" }) : undefined;
    const to = back !== undefined ? exitOwner && gripFrame(rigs, exitOwner, side) : undefined;
    if (back !== undefined && !to) return motionFailure("motion.custody", "reference", back,
      "a return posture", "The return frame is missing.");
    const lead = held.grips[0]!;
    const offset = Rigid.prepareRelative(lead.local)(handle);
    const stays: boolean = release === undefined;
    // A later path of the prop places both hands itself.
    const until = (): number => stays
      ? Math.min(taken.end, held.paths.find((p) => p.start > start)?.start ?? Infinity) : end;
    arms.push({
      performer, action, side, start, get end() { return stays ? until() : returned; },
      get kept() { return [{ start: time, end: until() }]; },
      station: target.site, follows: lead.side,
      base: (instant) => base(performer, instant),
      terms: ({ filmSecond: t }) => t < time ? null : {
        free: gripFreedom(performer, prop, taken, t <= until() ? 1 : left(t)), span: null,
        on: t <= until() ? gripMount(performer, prop, lead) : null },
      freeArm: start < time && (back === undefined || end < returned) ? {
        arrival: time, get release() { return until(); }, fixed: false,
        base: (instant) => base(performer, instant),
      } : undefined,
      at(instant, posed) {
        const carrying = gripFrame(rigs, posed, lead.side);
        if (!carrying) return null;
        const goal = Rigid.prepareCompose(carrying)(offset);
        const t = instant.filmSecond;
        if (t >= time && (!to || t <= end)) return goal;
        const [rested, u] = t < time ? [from, share((t - start) / (time - start))] as const
          : [to!, left(t)] as const;
        return { position: V.prepareLerp(rested.position, goal.position)(u),
          rotation: Q.prepareSlerp(rested.rotation, goal.rotation)(u) };
      },
    });
    if (stays) {
      held.grips.push(taken);
      return { success: true, value: held };
    }
    if (time < end) {
      contacts.push({ performer, action, part: side === "left" ? "leftHand" : "rightHand",
        kind: "grip", counterpart: prop, start: time, end,
        support: { kind: "prop", subject: prop, point: target.site, carries: false } });
    }
    return { success: true, value: null };
  }
  let seated: Reader.ISubject | undefined = drive && context.handlebars?.id === prop
    ? context.handlebars.seated : bars?.seated;
  if (rowing) {
    const posed = seated ?? owner;
    const station = props.carrier?.(prop, rowing.seat, { filmSecond: time });
    const seat = posed.bones && rigSite(rig, posed.bones, "seat");
    const shoulder = posed.bones?.[Index[side === "left" ? "leftUpperArm" : "rightUpperArm"]];
    const elbow = posed.bones?.[Index[side === "left" ? "leftLowerArm" : "rightLowerArm"]];
    const wrist = posed.bones?.[Index[side === "left" ? "leftHand" : "rightHand"]];
    if (!station || !seat || !shoulder || !elbow || !wrist)
      return motionFailure("motion.custody", "reference", prop,
        "a measured seat and arm", "The rower's attachment is unavailable.");
    const rotation = posed.root.rotation;
    const position = V.subtract(station.position, Q.rotateVector(rotation, seat.position));
    seated = { ...posed, root: seated?.root ?? { position, rotation } };
  }
  const approach = prepareApproach(context, side, start, time, targetFrame,
    !live && !drive ? owner : seated, course?.prop === prop ? course.bend : undefined,
    { free: gripFreedom(performer, prop, taken, 1), span: null, on: null });
  if (!approach.success) return approach;
  // The performance ends on its left limit. The hand arrives but no
  // outgoing grip is displayed at a closure on that boundary.
  if (time === terminal && !stages?.length) return { success: true, value: null };
  if (release !== undefined || (request.take === false && !held)) {
    if (held || stages?.length) return motionFailure("motion.custody", "service", prop,
      "a stationary contact", "The temporary grip needs a moving support.");
    if (time < end) {
      arms.push({ performer, action, side, start: time, end, station: target.site,
        terms: () => ({ free: gripFreedom(performer, prop, taken, 1), span: null, on: null }),
        at: (instant) => drive || live ? atHandle(instant) ?? null : targetFrame });
      contacts.push({ performer, action, part: side === "left" ? "leftHand" : "rightHand",
        kind: "grip", counterpart: prop, start: time, end,
        support: { kind: "prop", subject: prop, point: target.site, carries: false } });
    }
    if (back !== undefined) {
      const exit = base(performer, { filmSecond: returned, side: "left" });
      if (!exit) return motionFailure("motion.custody", "reference", back,
        "a return posture", "The return frame is missing.");
      const final = drive || live ? atHandle({ filmSecond: end, side: "left" }) : targetFrame;
      if (!final) return motionFailure("motion.custody", "reference", target.site,
        "the handle at release", "A driven handle has no release frame.");
      const read = prepareRigidPath([{ time: end, pose: final },
        { time: returned, pose: Rigid.prepareCompose(exit.root)(approach.value) }])!;
      arms.push({ performer, action, side, start: end, end: returned, kept: [{ start: end, end }],
        terms: ({ filmSecond }) => ({ free: gripFreedom(performer, prop, taken, left(filmSecond)), span: null, on: null }),
        at: (instant) => read(instant.filmSecond) });
    }
    return { success: true, value: null };
  }
  const hold: IHold = held ?? {
    index: custody.length, prop, performer, round: request.use?.round === true ? true : undefined,
    grips: [], paths: [], requiredUntil: time,
  };
  // Where the hand's own carrying posture is stated, the prop follows the hand.
  const keys: readonly IFrameKey[] = prepared.value.map((key) => key.carrySocket
    ? { ...key, pose: Rigid.prepareParent(handle)(key.carrySocket) } : key);
  const moved = prepareHoldPath(hold, row, keys, false, base, [{ start: time, end: time }, ...stagedSpans(stages, times)]);
  if (!moved.success) return moved;
  hold.grips.push(taken);
  if (!held) custody.push({ interval: { start: time, end }, prop, carrier: performer,
    site: socket, bone: grip.bone, moving: false, frame: Rigid.inverse(handle) });
  return { success: true, value: hold };
}
