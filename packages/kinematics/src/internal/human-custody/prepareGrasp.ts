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
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { rigSite } from "../performance/retainedRigs";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IHold } from "./IHold";
import { heldFrame } from "./heldFrame";
import { gripFrame } from "./gripFrame";
import { bearingHandle } from "./bearingHandle";
import { prepareApproach } from "./prepareApproach";
import { prepareHeldStages } from "./prepareHeldStages";
import { prepareHoldPath } from "./prepareHoldPath";
import { selectLiftGrip } from "./selectLiftGrip";
import { prepareRigidPath } from "./prepareRigidPath";
import { prepareUseHandle } from "./prepareUseHandle";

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
  if (target.along || (request.along !== undefined && request.along !== 0.5) || request.offset ||
      (request.use && (!request.take || held || context.bearing === prop)) ||
      request.elbow || request.digits || request.beneath || request.recourse?.length ||
      (request.carrierRecourse?.length && context.bearing) || request.arrive === "moving" || request.place ||
      (request.freedom && request.freedom.type !== "fixed") || (request.grip && request.grip !== site?.grip))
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
    if (!palm || palm.bone !== grip.bone || diameter === undefined || !(diameter > 0 && Number.isFinite(diameter)))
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
  const drive = props.drives?.has(prop) ? props.drives : undefined;
  if (drive && (held || request.take !== false)) return motionFailure("motion.custody", "service", prop,
    "a driven contact without transport", "The moving handle needs its own attachment law.");
  let fitted: IAutoMoviePose | undefined;
  let carry: IHold["paths"][number]["carry"];
  const free = request.take && !held && !request.use && !request.freedom && handle === raw;
  const precision = free && site?.grip === "precision" && (site.symmetry === "round" || site.symmetry === "half");
  const solids = props.participants?.get(prop)?.shapes;
  const solid = solids?.length === 1 ? solids[0] : undefined;
  const sphere = props.spheres?.get(prop);
  const centre = sphere?.centre ?? (solid?.kind === "sphere" ? solid.transform.position : undefined);
  const radius = sphere?.radius ?? (solid?.kind === "sphere" ? solid.radius : undefined);
  const ball = free && site?.kind === "handle" && site.symmetry === "round" && radius !== undefined &&
    radius > 0 && site.aperture === 2 * radius && centre !== undefined && V.equals(centre, raw.position);
  const diameter = free && !ball && site?.kind === "handle" && site.symmetry === "round" &&
    site.grip === "power" && site.length && site.aperture && site.aperture > 0 ? site.aperture : undefined;
  const prepared = precision || ball || diameter ? prepareHeldStages(context, owner, prop, entry, time, stages) : undefined;
  if (prepared && !prepared.success) return prepared;
  if (request.use) {
    const use = prepareUseHandle(rig, owner, side, action, entry, raw, grip.frame,
      props.sites.get(prop)?.get(request.use.tip), request.use, site?.symmetry, site?.aperture);
    if (!use.success) return use;
    handle = use.value.handle;
    fitted = use.value.pose;
  } else if (prepared) {
    const choice = selectLiftGrip(context, rig, side, owner, grip.frame, raw, prepared.value, !!ball, diameter);
    if (choice) {
      handle = choice.handle;
      fitted = choice.poses[0];
      // After the vertical lift a free transfer to the carrying posture
      // follows the arm. Preserve the two exact, rigid attachment endpoints.
      const last = stages?.at(-1);
      if ((ball || diameter) && last?.type === "goal" && last.goal.target.type === "proportional" &&
          choice.poses.length === prepared.value.length && choice.poses.length >= 3)
        carry = { start: prepared.value.at(-2)!.time, end: prepared.value.at(-1)!.time,
          opening: choice.poses.at(-2)!, closure: choice.poses.at(-1)! };
    }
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
  // A supporting grip follows the hand already moving the prop. A new
  // transport path here would replace the lead wrist's own reach.
  if (held && !held.paths.length && request.take === false && !stages?.length && release === undefined) {
    const opening = base(performer, { filmSecond: start });
    const from = opening && gripFrame(rigs, opening, side);
    if (!from) return motionFailure("motion.custody", "reference", side,
      "a measured opening grip", "The supporting hand has no entry pose.");
    const lead = held.grips[0]!;
    const offset = Rigid.prepareRelative(lead.local)(handle);
    const support = { side, site: target.site, local: handle, start: time, end };
    held.grips.push(support);
    const { share } = Sampling.prepareMinimumJerk();
    arms.push({
      performer, action, side, start, get end() { return Math.min(support.end, held.paths[0]?.start ?? Infinity); },
      station: target.site, follows: lead.side,
      at(instant, posed) {
        const carrying = gripFrame(rigs, posed, lead.side);
        if (!carrying) return null;
        const goal = Rigid.prepareCompose(carrying)(offset);
        if (instant.filmSecond >= time) return goal;
        const u = share((instant.filmSecond - start) / (time - start));
        return { position: V.prepareLerp(from.position, goal.position)(u),
          rotation: Q.prepareSlerp(from.rotation, goal.rotation)(u) };
      },
    });
    return { success: true, value: held };
  }
  let seated: Reader.ISubject | undefined = bars?.seated;
  if (rowing) {
    const station = props.carrier?.(prop, rowing.seat, { filmSecond: time });
    const seat = owner.bones && rigSite(rig, owner.bones, "seat");
    const shoulder = owner.bones?.[Index[side === "left" ? "leftUpperArm" : "rightUpperArm"]];
    const elbow = owner.bones?.[Index[side === "left" ? "leftLowerArm" : "rightLowerArm"]];
    const wrist = owner.bones?.[Index[side === "left" ? "leftHand" : "rightHand"]];
    if (!station || !seat || !shoulder || !elbow || !wrist)
      return motionFailure("motion.custody", "reference", prop,
        "a measured seat and arm", "The rower's attachment is unavailable.");
    const rotation = owner.root.rotation;
    const position = V.subtract(station.position, Q.rotateVector(rotation, seat.position));
    const root = { position, rotation };
    const reach = V.distance(shoulder.worldPosition, elbow.worldPosition) +
      V.distance(elbow.worldPosition, wrist.worldPosition) + V.length(grip.frame.position);
    const distance = V.distance(Rigid.preparePoint(root)(shoulder.worldPosition), targetFrame.position);
    if (distance > reach) return motionFailure("motion.custody", "reach", distance,
      "an oar handle within " + reach + " m of the shoulder",
      "The handle lies outside the seated arm's reach at the catch.", ["target", "site"]);
    seated = { ...owner, root };
  }
  const approach = prepareApproach(context, side, start, time, targetFrame,
    (request.take && !held || bar) && !live && !drive ? owner : seated, fitted,
    course?.prop === prop ? course.bend : undefined);
  if (!approach.success) return approach;
  // The performance ends on its left limit. The hand arrives but no
  // outgoing grip is displayed at a closure on that boundary.
  if (time === terminal && !stages?.length) return { success: true, value: null };
  if (release !== undefined || (request.take === false && !held)) {
    if (held || stages?.length) return motionFailure("motion.custody", "service", prop,
      "a stationary contact", "The temporary grip needs a moving support.");
    if (time < end) {
      arms.push({ performer, action, side, start: time, end, station: target.site,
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
      arms.push({ performer, action, side, start: end, end: returned, at: (instant) => read(instant.filmSecond) });
    }
    return { success: true, value: null };
  }
  const hold: IHold = held ?? {
    index: custody.length, prop, performer, grips: [], paths: [], requiredUntil: time,
  };
  const keys = prepared ?? prepareHeldStages(context, owner, prop, entry, time, stages);
  if (!keys.success) return keys;
  const moved = prepareHoldPath(hold, row, keys.value, false, base, carry);
  if (!moved.success) return moved;
  hold.grips.push({ side, site: target.site, local: handle, start: time, end });
  if (!held) custody.push({ interval: { start: time, end }, prop, carrier: performer,
    site: socket, bone: grip.bone, moving: false, frame: Rigid.inverse(handle) });
  return { success: true, value: hold };
}
