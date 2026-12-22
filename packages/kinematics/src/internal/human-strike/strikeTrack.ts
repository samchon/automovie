import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryInterpolationOperations as Interpolation,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionHumanReach as Reach,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Quaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { FRAMES } from "../body-solve/FRAMES";
import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IBodyMount } from "../body-solve/IBodyMount";
import type { IBodyTerms } from "../body-solve/IBodyTerms";
import { levelLimbPole } from "../human-action/levelLimbPole";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { targetMount } from "../human-goals/targetMount";
import { prepareAxisWrist } from "../human-held-reach/prepareAxisWrist";
import { motionFailure } from "../motion/motionFailure";
import type { IStrikeCover } from "./IStrikeCover";
import type { IStrikeHabit } from "./IStrikeHabit";
import type { IStrikeMaterial } from "./IStrikeMaterial";
import type { IStrikePlan } from "./IStrikePlan";
import type { IStrikeTrack } from "./IStrikeTrack";
import { partSpan } from "./partSpan";
import { prepareBracedHand } from "./prepareBracedHand";
import { prepareStrikeUnits } from "./prepareStrikeUnits";
import { regionRadius } from "./regionRadius";
import { shadowFrame } from "./shadowFrame";

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding, null>;

const UP: Vector = { x: 0, y: 1, z: 0 };
const FORWARD: Vector = { x: 0, y: 0, z: 1 };

/** One instant of the path. */
interface IStation {
  readonly pose: Frame;
  /** 0 in the entered pose and back in the pose beneath, 1 at the contact. */
  readonly share: number;
}

/**
 * The path of a striking part as one closed curve: to the chamber, through the
 * contact at the declared velocity, to the turn and back.
 *
 * The curve is stated for the part alone, on whichever bone it lies. The rest of
 * the body follows in the solve.
 */
export function strikeTrack(
  context: IGoalContext,
  row: Reader.IAction,
  plan: IStrikePlan,
  material: IStrikeMaterial,
  { speed: stated, delay, miss }: IStrikeHabit,
  cover?: IStrikeCover,
): Result<IStrikeTrack> {
  const { performer, action } = row;
  const { limb, side, goal, start, delivery, contact, turn, end, back, direction, swing } = plan;
  const { bone, frame, alignment } = material;
  const path: string[] = [action, limb ?? bone];
  const held: string | undefined = goal.effector.type === "held" ? goal.effector.prop : undefined;
  function refuse(kind: "range" | "timing" | "reference" | "conflict", value: string, expected: string, reason: string) {
    return motionFailure("motion.strike", kind, value, expected, reason, path);
  }
  /** The striking part in the pose beneath, with the root that carries it. */
  function beneath(instant: Reader.IInstant): Result<{ root: Frame; pose: Frame }> {
    const sampled = held !== undefined && context.traceEntry
      ? context.traceEntry(performer, instant) : context.base(performer, instant);
    if (sampled && "success" in sampled) {
      if (!sampled.success) return sampled;
      if (!sampled.value) return refuse("reference", bone, "a tool in the striking hand", "The delivery has no starting pose.");
      const root = context.base(performer, instant)?.root;
      return root ? { success: true, value: { root, pose: Rigid.prepareCompose(sampled.value)(frame) } }
        : refuse("reference", performer, "the placed base", "The delivery has no carrier.");
    }
    const joint = sampled?.bones?.[Index[bone]];
    return sampled && joint ? { success: true, value: { root: sampled.root,
      pose: Rigid.prepareCompose(Rigid.prepareCompose(sampled.root)(Rigid.bone(joint)))(frame) } }
      : refuse("reference", bone, "the joint that carries the striking part", "The delivery has no starting pose.");
  }
  const entry = beneath({ filmSecond: start, ...(held !== undefined ? { side: start > 0 ? "left" : "right" } : {}) });
  if (!entry.success) return entry;
  const entered: Frame = entry.value.pose;

  // ozz-animation 744eb9d9 src/animation/runtime/ik_aim_job.cc:123-183,
  // test/animation/runtime/ik_aim_job_tests.cc:157-191. A cut turns the
  // edge into the stroke while the shaft lies along the target's +Z.
  if ((alignment === "edge" || swing) && Math.abs(direction.z) > 128 * Number.EPSILON)
    return refuse("range", action, "a stroke perpendicular to the working line",
      "The cutting direction and shaft cannot share a rigid frame.");
  const turnLocal: Quaternion = alignment === "edge" ? Rotation.aimPlane(FORWARD, UP, FORWARD, direction, 0)
    : alignment === "shaft" ? Rotation.shortestArcBetween(FORWARD, direction)
    : alignment === "contact" ? { x: 0, y: 0, z: 1, w: 0 } : Q.identity();
  const shaft = alignment === "shaft" || alignment === "axis"
    ? prepareAxisWrist(frame, Rigid.prepareParent(frame)(entered)) : undefined;

  // ---- the landing
  const impact: Reader.IInstant = { filmSecond: contact, side: "left" };
  const shadow = goal.target.type === "surfacePatch" && "kind" in goal.target.of && goal.target.of.kind === "none"
    ? { of: goal.target.of, placement: goal.target.placement } : undefined;
  function locate(target: Target, instant: Reader.IInstant): Result<Frame> {
    if (target.type === "world") return { success: true, value: target.transform };
    const owner = context.base(performer, instant);
    return owner ? goalFrame(context, target, instant, owner)
      : refuse("reference", performer, "the placed base at the strike instant", "No target frame can be resolved.");
  }
  let target: Result<Frame>;
  if (cover) target = { success: true, value: cover.frame };
  else if (shadow) {
    const actor = context.base(performer, { filmSecond: start });
    const placed = actor && shadow.placement.type === "offset"
      ? shadowFrame(shadow.of, shadow.placement, actor, context.rigs.get(performer)) : null;
    target = placed ? { success: true, value: placed } : refuse("reference", performer,
      "a measured performer and an offset in the plane", "The virtual opponent has no place.");
  } else target = locate(goal.target, plan.tracking === "live" ? impact : { filmSecond: start });
  if (!target.success) return target;
  let offset: Frame | undefined = goal.offset;
  if (miss && !cover) {
    const radius: number | null = regionRadius(context, goal.target, performer);
    if (radius === null) return refuse("reference", action, "the solids of the struck region",
      "A blow spreads within the width of the region that it lands on.");
    const [x, z] = miss(V.distance(entered.position, target.value.position) / (contact - start), radius);
    offset = { position: V.add(offset?.position ?? { x: 0, y: 0, z: 0 }, { x, y: 0, z }),
      rotation: offset?.rotation ?? Q.identity() };
  }
  const drive: Vector = Q.rotateVector(target.value.rotation, direction);
  let beside: Vector = { x: 0, y: 0, z: 0 };
  if (plan.graze) {
    // Across the line in the plane of the surface. A straight blow leaves that
    // direction to the surface's own tangent.
    const across: Vector = V.cross(Q.rotateVector(target.value.rotation, UP), drive);
    const aside: Vector = V.length(across) > 0 ? V.normalize(across)
      : Q.rotateVector(target.value.rotation, { x: 1, y: 0, z: 0 });
    const attitude: Quaternion = Rigid.prepareParent(frame)(landing(target.value)).rotation;
    const width: number | null = partSpan(context.rigs.get(performer), bone, Q.rotateVector(Q.inverse(attitude), aside));
    if (width === null) return refuse("reference", bone, "the solids of the striking part",
      "A glancing blow passes by the width of the part that strikes.");
    beside = V.scale(aside, width);
  }
  function landing(placed: Frame): Frame {
    const aimed: Frame = offset ? Rigid.prepareCompose(placed)(offset) : placed;
    const above: Vector = plan.clearance === undefined ? aimed.position
      : V.addScaled(aimed.position, Q.rotateVector(aimed.rotation, UP), plan.clearance);
    // The target frame already carries its tangent. Oppose the normal
    // without replacing that tangent with a body heading.
    const pose: Frame = { position: V.add(above, beside), rotation: Q.multiply(aimed.rotation, turnLocal) };
    return shaft ? Rigid.prepareCompose(shaft(pose))(frame) : pose;
  }
  const hit: Frame = landing(target.value);
  const moves: boolean = !cover && !shadow && goal.target.type !== "world";
  const live: boolean = moves && plan.tracking === "live";
  const corrected: boolean = moves && plan.tracking === "corrected";
  /** The landing on a moving target as it is seen, the planned one where the target has no place of its own. */
  function mark(instant: Reader.IInstant, owner: Reader.ISubject): Frame {
    if (!live) return hit;
    const seen: Reader.IInstant = delay > 0 && instant.filmSecond < contact
      ? { filmSecond: Math.max(start, instant.filmSecond - delay) } : instant;
    const moving = goalFrame(context, goal.target, seen, owner);
    return moving.success ? landing(moving.value) : hit;
  }
  const lands: boolean = plan.feint === undefined && plan.clearance === undefined && !plan.extend;
  const mount: IBodyMount | null = !lands ? null : cover ? cover.mount
    : live || corrected ? targetMount(context, goal.target, impact, performer) : null;

  // ---- the corrections
  // Every shown frame is one look at the target. Its change since the last one
  // enters after the delay, so what moves within the delay of the contact is missed.
  const units: { start: number; displacement: Vector; turn?: Quaternion }[] = [...plan.corrections];
  if (corrected) {
    let last: Frame = hit;
    for (let k: number = 1; start + k / FRAMES + delay < contact; ++k) {
      const seen = locate(goal.target, { filmSecond: start + k / FRAMES });
      if (!seen.success) return seen;
      const next: Frame = landing(seen.value);
      units.push({ start: start + k / FRAMES + delay, displacement: V.subtract(next.position, last.position),
        turn: Q.multiply(next.rotation, Q.inverse(last.rotation)) });
      last = next;
    }
  }
  const correct = prepareStrikeUnits(units, contact);
  /** Where the part meets the target that it saw, on the target where that is at the contact. */
  let onto: Frame | undefined;
  if (corrected && mount) {
    const met = locate(goal.target, impact);
    if (!met.success) return met;
    onto = Rigid.prepareRelative(landing(met.value))(correct(hit, contact));
  }
  /** The landing as the struck target carries it on. */
  function borne(instant: Reader.IInstant, owner: Reader.ISubject): Frame {
    const moving = onto && goalFrame(context, goal.target, instant, owner);
    return onto && moving?.success ? Rigid.prepareCompose(landing(moving.value))(onto)
      : correct(mount ? mark(instant, owner) : hit, contact);
  }

  // ---- the chamber
  // Keep the signed arc, including turns larger than half a revolution.
  // three.js 7817146 src/math/Quaternion.js:378-389 and
  // test/unit/src/math/Quaternion.tests.js:417-438.
  const plane: Vector | undefined = swing ? V.cross(Q.rotateVector(hit.rotation, FORWARD), drive) : undefined;
  if (plane && V.length(plane) <= 0) return refuse("range", action, "a swing plane",
    "The leading direction is parallel to the shaft.");
  const arc = plane && Q.prepareAxisAngle(plane);
  let chamber: Frame = entered;
  let wound: boolean = false;
  let chamberRoot: Frame | null = entry.value.root;
  if (plan.windup || swing) {
    const windup: Reach.IWindup | undefined = plan.windup;
    if (swing && windup?.rotation) return refuse("conflict", action, "one windup orientation",
      "A swing and a joint rotation both set the windup.");
    const place = windup?.target && locate(windup.target, { filmSecond: delivery });
    if (place && !place.success) return place;
    const root = context.base(performer, { filmSecond: delivery })?.root ?? null;
    // For positive swing the point leads along drive. Rotate the shaft
    // backwards from impact about shaft x drive to recover the windup.
    const rotation: Quaternion = arc && swing ? Q.multiply(arc(-swing), hit.rotation)
      : windup?.rotation ? Q.multiply(windup.rotation, frame.rotation)
      : limb?.endsWith("Arm") ? hit.rotation : entered.rotation;
    chamber = { position: place ? place.value.position : entered.position, rotation };
    wound = true;
    chamberRoot = !place || ownFrame(windup!.target!, performer) ? root : null;
    if (delivery === start && (V.distance(entered.position, chamber.position) !== 0 ||
        Q.angle(entered.rotation, chamber.rotation) !== 0))
      return refuse("timing", action, "time to enter the windup", "The entered pose differs from the requested windup.");
  }
  // What the body carries at the start of a span moves with it until the span
  // ends. The weights of the span take that share out with zero slope.
  const enteredBy = carried(entered, entry.value.root);
  const chamberBy = wound ? carried(chamber, chamberRoot) : enteredBy;

  // ---- the delivery
  const duration: number = contact - delivery;
  const travel: number = turn - contact;
  const span: number = V.distance(hit.position, chamber.position);
  const speed: number = plan.feint !== undefined ? 0 : stated ?? 2 * span / duration;
  const velocity: Vector = V.scale(drive, speed);
  // On u = f / (f + g (1 - f)) a cubic with end slope 2 is u^2: the part starts
  // at rest, never turns back on a straight line and meets the contact at speed.
  const gain: number = span > 0 ? Math.max(1, speed * duration / span / 2) : 1;
  const follow: number = cover || plan.feint !== undefined ? 0
    : plan.follow ?? (travel > 0 ? speed * travel / 2 : 0);
  // Even braking s = d u (2 - u), on a clock that leaves the contact at speed.
  const ratio: number = follow > 0 ? speed * travel / follow / 2 : 1;
  const parting: number = plan.follow === null && travel === 0 && !cover && (!lands || plan.graze) ? speed : 0;
  const jerk = Sampling.prepareMinimumJerk();
  function delivered(instant: Reader.IInstant, owner: Reader.ISubject): IStation {
    const f: number = (instant.filmSecond - delivery) / duration;
    const u: number = f / (f + gain * (1 - f));
    const [h00, , h01, h11] = Interpolation.cubicHermiteBasis(u, 0);
    const from: Frame = chamberBy(owner.root);
    const seen: Frame = mark(instant, owner);
    // The displacement of a moving target enters with a weight that has no value
    // and no slope at the contact, so its speed adds nothing to the declared one.
    const to: Vector = V.addScaled(hit.position, V.subtract(seen.position, hit.position), h00);
    const share: number = h01 * (plan.feint ?? 1);
    const aim: Quaternion = seen === hit ? hit.rotation : Q.prepareSlerp(hit.rotation, seen.rotation)(h00);
    return { share, pose: {
      position: V.addScaled(V.prepareLerp(from.position, to)(share), velocity, duration / gain * h11),
      rotation: arc && swing ? Q.multiply(arc((share - 1) * swing), aim) : Q.prepareSlerp(from.rotation, aim)(share),
    } };
  }
  /** The part pressed on past the contact, on the target as it moves. */
  function pressed(instant: Reader.IInstant, owner: Reader.ISubject): IStation {
    if (plan.feint !== undefined) {
      const { pose, share } = delivered(impact, owner);
      return { share, pose: correct(pose, contact) };
    }
    const t: number = travel > 0 ? Math.min(1, (instant.filmSecond - contact) / travel) : 1;
    const u: number = ratio * t / (1 - t + ratio * t);
    const on: Frame = borne(instant, owner);
    return { share: 1, pose: { position: V.addScaled(on.position, drive, follow * (u * (2 - u))), rotation: on.rotation } };
  }

  // ---- the return
  let rest: ((root: Frame) => Frame) | undefined;
  let finish: IStation | undefined;
  if (turn < end) {
    const owner = context.base(performer, { filmSecond: turn, side: "left" });
    if (!owner) return refuse("reference", performer, "the placed base at the turn", "The blow has no end.");
    finish = pressed({ filmSecond: turn, side: "left" }, owner);
    if (back !== undefined) {
      const home = beneath({ filmSecond: back, side: "left" });
      if (!home.success) return home;
      rest = carried(home.value.pose, home.value.root);
    }
  }
  function returned(filmSecond: number, owner: Reader.ISubject): IStation {
    if (!rest || back === undefined) return finish!;
    const t: number = Math.min(1, (filmSecond - turn) / (back - turn));
    const [h00, h10, h01] = Interpolation.cubicHermiteBasis(t, 0);
    const to: Frame = rest(owner.root);
    const place: Vector = V.prepareLerp(finish!.pose.position, to.position)(h01);
    return { share: h00 * finish!.share, pose: {
      position: V.addScaled(place, drive, parting * (back - turn) * h10),
      rotation: Q.prepareSlerp(finish!.pose.rotation, to.rotation)(h01),
    } };
  }
  function station(instant: Reader.IInstant, owner: Reader.ISubject): IStation {
    const t: number = instant.filmSecond;
    if (t < delivery) {
      const u: number = jerk.share((t - start) / (delivery - start));
      const from: Frame = enteredBy(owner.root);
      const to: Frame = chamberBy(owner.root);
      return { share: 0, pose: correct({ position: V.prepareLerp(from.position, to.position)(u),
        rotation: Q.prepareSlerp(from.rotation, to.rotation)(u) }, t) };
    }
    if (t < contact) {
      const { pose, share } = delivered(instant, owner);
      return { share, pose: correct(pose, t) };
    }
    if (t <= turn) return pressed(instant, owner);
    return returned(t, owner);
  }

  // ---- what the contact leaves open
  const spin: Vector | null = alignment === "contact" ? UP : alignment === "shaft" || alignment === "axis" ? FORWARD : null;
  const motions: readonly IBodyFreedom.IMotion[] = spin ? [{
    type: "turn", axis: Q.rotateVector(frame.rotation, spin), point: frame.position, least: -180, most: 180,
  }] : [];
  const id: string = `${action}:${bone}:${contact}`;
  function terms(filmSecond: number, share: number): IBodyTerms | null {
    const on: IBodyMount | null = contact - 1 / FRAMES <= filmSecond && filmSecond <= turn ? mount : null;
    return on || motions.length ? { free: motions.length ? [{ id, share, motions }] : [], span: null, on } : null;
  }
  const exact = (filmSecond: number): boolean =>
    lands && contact - 1 / FRAMES <= filmSecond && filmSecond <= contact;
  const point: IStrikeTrack["point"] = { bone, side, effector: goal.effector, frame,
    axis: alignment === "shaft" ? "z" : "y", velocity };

  if (!limb || bone !== (limb.endsWith("Arm") ? `${side!}Hand` : `${side!}Foot`))
    return { success: true, value: { type: "pin", point, pin: {
      performer, action, bone, local: frame, start, end,
      at(instant) {
        const owner = context.base(performer, instant);
        if (!owner || instant.filmSecond < start || instant.filmSecond > end) return null;
        const { pose, share } = station(instant, owner);
        // A contact by its normal alone fixes no attitude of a joint or a head.
        const turned: boolean = alignment === "frame";
        const given = terms(instant.filmSecond, share);
        return { position: pose.position, rotation: turned ? pose.rotation : null,
          reach: exact(instant.filmSecond) ? "exact" : "along", terms: given && { ...given, free: [] } };
      },
    } } };

  const lower: Bone = limb.endsWith("Arm") ? `${side!}LowerArm` : `${side!}LowerLeg`;
  const upper: Bone = limb.endsWith("Arm") ? `${side!}UpperArm` : `${side!}UpperLeg`;
  /** Where the middle joint bends to: the declared pole, or the entered plane. */
  function bendOf(bend: Reach.IElbow | undefined, instant: Reader.IInstant, owner: Reader.ISubject, tip: Vector): Result<Vector> {
    const middle = owner.bones?.[Index[lower]];
    if (!middle) return refuse("reference", lower, "the posed middle joint", "The strike has no bend plane.");
    if (bend?.type === "pole") {
      const pole = goalFrame(context, bend.target, instant, owner);
      return pole.success ? { success: true, value: pole.value.position } : pole;
    }
    const root = owner.bones?.[Index[upper]];
    const last = owner.bones?.[Index[bone]];
    if ((bend?.type === "level" || bend?.type === "forearmLevel") && root && last) {
      const from: Vector = Rigid.preparePoint(owner.root)(root.worldPosition);
      return { success: true, value: levelLimbPole(from, tip,
        V.distance(root.worldPosition, middle.worldPosition), V.distance(middle.worldPosition, last.worldPosition),
        bend.type === "level" ? from.y : tip.y,
        Q.rotateVector(owner.root.rotation, { x: side === "left" ? 1 : -1, y: 0, z: 0 })) };
    }
    return { success: true, value: Rigid.preparePoint(owner.root)(middle.worldPosition) };
  }
  const brace = plan.brace && prepareBracedHand(context.rigs.get(performer), side!, plan.brace, frame.position);
  if (plan.brace && !brace)
    return motionFailure("motion.strike", "range", action, "a measured arm and admitted wrist and forearm angles",
      "The hand cannot take this brace.", [...path, "brace"]);
  // The wrist locks in the chamber, or on the way where the blow has none.
  const locks: number = delivery > start ? delivery : contact;
  const parent = Rigid.prepareParent(frame);
  return { success: true, value: { type: "goal", point, track: {
    performer, action, limb, start, end, held,
    terms(instant) {
      const owner = context.base(performer, instant);
      return owner ? terms(instant.filmSecond, station(instant, owner).share) : null;
    },
    at(instant, owner) {
      const t: number = instant.filmSecond;
      if (t < start || t > end) return { success: true, value: null };
      let { pose } = station(instant, owner);
      const wind = plan.windup?.bend ? bendOf(plan.windup.bend, instant, owner, parent(pose).position) : undefined;
      if (wind && !wind.success) return wind;
      const main = bendOf(plan.bend, instant, owner, parent(pose).position);
      if (!main.success) return main;
      const u: number = t < delivery ? 0 : t >= contact ? 1 : (t - delivery) / duration;
      const bend: Vector = wind ? V.prepareLerp(wind.value, main.value)(jerk.share(u)) : main.value;
      if (brace) {
        const locked: Quaternion | null = brace(owner, pose.position, bend);
        if (!locked) return refuse("reference", action, "a posed shoulder and a bend plane",
          "The braced hand has no arm to aim it.");
        const weight: number = t < locks ? jerk.share((t - start) / (locks - start))
          : t <= turn || back === undefined ? 1 : 1 - Interpolation.cubicHermiteBasis((t - turn) / (back - turn), 0)[2];
        const free: Quaternion = t < locks ? enteredBy(owner.root).rotation : rest?.(owner.root).rotation ?? pose.rotation;
        const firm: Quaternion = Q.multiply(locked, frame.rotation);
        pose = { position: pose.position, rotation: weight < 1 ? Q.prepareSlerp(free, firm)(weight) : firm };
      }
      const tip: Frame = parent(pose);
      return { success: true, value: { point: tip.position, rotation: tip.rotation, bend,
        reach: exact(t) ? "exact" : "along",
        ...(t === contact && lands ? { contact: frame.position, touch: true } : {}) } };
    },
  } } };
}

/** A frame that a root carries, null for one that stands in the world. */
function carried(frame: Frame, root: Frame | null): (root: Frame) => Frame {
  if (!root) return () => frame;
  const local: Frame = Rigid.prepareRelative(root)(frame);
  return (now) => Rigid.prepareCompose(now)(local);
}

/** Whether a target belongs to the performer's own body. */
function ownFrame(target: Target, performer: string): boolean {
  if (target.type === "root" || target.type === "site" || target.type === "link" || target.type === "place")
    return target.entity === undefined || target.entity === performer;
  return (target.type === "offset" || target.type === "turn" || target.type === "proportional" ||
    target.type === "extended") && ownFrame(target.of, performer);
}
