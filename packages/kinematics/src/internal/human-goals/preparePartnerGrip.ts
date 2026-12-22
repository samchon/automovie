import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IBodyMount } from "../body-solve/IBodyMount";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareHandOpening } from "../human-hand/prepareHandOpening";
import { motionFailure } from "../motion/motionFailure";
import { contactMotions } from "./contactMotions";
import { goalFrame } from "./goalFrame";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { meetingPalm } from "./meetingPalm";
import { prepareHoldApproach } from "./prepareHoldApproach";

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding, null>;

const UP: Vector = { x: 0, y: 1, z: 0 };
const FORWARD: Vector = { x: 0, y: 0, z: 1 };
const HALF_TURN = { x: 0, y: 0, z: 1, w: 0 } as const;
/** Fingers lie across an arm or along it, never the other way round. */
const QUARTER: number = 90;

/**
 * A hand on another performer's body, carried by the partner's own bone.
 *
 * Across a limb the fingers follow its circumference. Two hands that name each
 * other's palm clasp: they meet between the shoulders at one share of both
 * reaches, below the line by as much as the upper arms can hang. That is where
 * the reference shows the clasp. No body is placed for it: the two hands hold to
 * each other, and the solve finds the place that both bodies reach.
 */
export function preparePartnerGrip(
  context: IGoalContext,
  row: Reader.IAction,
  grip: Extract<IHumanAction.Part, { type: "gripOn" }>["props"],
): Result<{ arm: IGoalTrack; contact: Reader.IContact }> {
  const { side, target, start, time, release, back } = grip;
  const partner = target.entity;
  const palm = side === "left" ? "palmLeft" as const : "palmRight" as const;
  if (!partner || partner === row.performer || target.type !== "site" ||
      grip.take || grip.stages?.length || grip.along !== undefined || target.along || grip.offset ||
      grip.elbow || grip.digits || grip.beneath || grip.recourse?.length || grip.carrierRecourse?.length ||
      grip.arrive === "moving" || grip.place || (target.site === palm && grip.freedom) || grip.grip || grip.use)
    return motionFailure("motion.grip", "service", partner ?? null,
      "a direct grip on a declared partner site or a same-side palm clasp",
      "This grip requires another contact or transfer law.");
  const clasp: boolean = target.site === palm;
  const rig = context.rigs.get(row.performer);
  const other = context.rigs.get(partner);
  const site = rig?.sites.get(palm);
  const held = other?.sites.get(target.site);
  if (!site || site.bone !== `${side}Hand` || !held)
    return motionFailure("motion.grip", "reference", target.site, "a measured palm and partner site",
      "The partner target site is missing.");
  const seconds = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const begin = start === undefined ? row.entry : seconds.get(start);
  const arrival = seconds.get(time);
  const departure = release === undefined ? undefined : seconds.get(release);
  const end = back === undefined ? undefined : seconds.get(back);
  if (begin === undefined || arrival === undefined || departure === undefined || end === undefined ||
      begin >= arrival || arrival >= departure || departure >= end)
    return motionFailure("motion.grip", "timing", time, "one approach, grip and withdrawal",
      "The partner grip requires a complete contact window.");

  // ---- the palm on what it holds
  const material: Frame = site.frame;
  const hand = Index[`${side}Hand`];
  let motions: readonly IBodyFreedom.IMotion[];
  let id: string = `${row.action}:${side}:grip:${arrival}`;
  let place: (instant: Reader.IInstant, owner: Reader.ISubject) => Result<Frame>;
  if (clasp) {
    const first: boolean = row.performer < partner;
    const pair = first ? [row.performer, partner] as const : [partner, row.performer] as const;
    // The two palms face each other, so one value turns both the same way.
    id = `clasp:${pair[0]}:${pair[1]}:${side}:${arrival}`;
    const deviation = (rig?.skeleton?.bones.find(({ bone }) => bone === `${side}Hand`)?.constraint ??
      Range[`${side}Hand`])?.abduction;
    motions = deviation ? [{ type: "turn", axis: Q.rotateVector(material.rotation, UP), point: material.position,
      least: Math.min(0, deviation.min), most: Math.max(0, deviation.max) }] : [];
    const web = meetingPalm(Q.identity(), false, side, rig);
    place = (instant) => {
      const shared = claspFrame(context, pair, side, instant);
      return shared ? { success: true, value: { position: shared.position, rotation: Q.multiply(first
        ? shared.rotation : Q.multiply(shared.rotation, { x: 1, y: 0, z: 0, w: 0 }), web) } }
        : motionFailure("motion.grip", "reference", row.performer, "two separate measured shoulders",
          "The clasp has no line between the partners.");
    };
  } else {
    const open = grip.freedom && contactMotions(grip.freedom, material);
    if (open === null) return motionFailure("motion.grip", "service", grip.freedom!.type,
      "a turn about a declared line within ordered bounds", "The contact freedom needs another law.",
      [row.action, time, "freedom"]);
    motions = open ? open.motions : [{ type: "turn", axis: Q.rotateVector(material.rotation, UP),
      point: material.position, least: -QUARTER, most: QUARTER }];
    const turned = open && open.bias !== 0
      ? Q.multiply(HALF_TURN, Q.prepareAxisAngle(open.axis)(-open.bias)) : HALF_TURN;
    place = (instant, owner) => {
      const on = goalFrame(context, target, instant, owner);
      return on.success ? { success: true, value: { position: on.value.position,
        rotation: Q.multiply(on.value.rotation, turned) } } : on;
    };
  }
  const mount: IBodyMount = { performer: partner, bone: held.bone };

  // ---- the way there and back
  const wrist = Rigid.prepareParent(material);
  // The palm comes to the surface along its own normal, from as far off as the
  // hand is long to its palm.
  const way = prepareHoldApproach(begin, arrival, departure, end, {
    normal: V.scale(Q.rotateVector(material.rotation, UP), -1), distance: V.length(material.position),
  });
  const opening = prepareHandOpening(rig, side, clasp ? null : "flat");
  const until: number = Math.min(end, row.interval.end);
  return { success: true, value: {
    arm: {
      performer: row.performer, action: row.action, limb: `${side}Arm`, start: begin, end: until,
      terms: ({ filmSecond }) => filmSecond < begin || filmSecond > end ? null : {
        free: motions.length ? [{ id, share: way(filmSecond).share, motions }] : [],
        span: null, on: way(filmSecond).touch ? mount : null,
      },
      at(instant, owner) {
        const t: number = instant.filmSecond;
        if (t < begin || t > until) return { success: true, value: null };
        const tip = owner.bones?.[hand];
        const middle = owner.bones?.[Index[`${side}LowerArm`]];
        if (!tip || !middle) return motionFailure("motion.grip", "reference", side, "a posed arm",
          "The partner grip has no measured bend plane.");
        const placed = place(instant, owner);
        if (!placed.success) return placed;
        const { share, touch, place: come } = way(t);
        const { position, rotation } = come(Rigid.prepareCompose(owner.root)(Rigid.bone(tip)), wrist(placed.value));
        return { success: true, value: {
          point: position, rotation,
          bend: Rigid.preparePoint(owner.root)(middle.worldPosition),
          reach: touch ? "exact" : "along",
          ...(touch ? { contact: material.position, touch: true as const } : {}),
          ...(opening ? { fitted: opening(owner, share) } : {}),
        } };
      },
    },
    contact: {
      performer: row.performer, action: row.action, part: `${side}Hand`,
      start: arrival, end: departure, kind: "grip", counterpart: partner, region: palm,
      support: clasp ? { kind: "person", subject: partner, type: "region", region: palm }
        : { kind: "person", subject: partner, type: "bone", bone: held.bone },
    },
  } };
}

/** The first hand's palm in a clasp of two same-side hands, in the reference of both bodies. */
function claspFrame(
  context: IGoalContext,
  pair: readonly [string, string],
  side: AutoMovieHumanSide,
  instant: Reader.IInstant,
): Frame | null {
  function arm(id: string): { origin: Vector; upper: number; reach: number } | null {
    const actor = context.base(id, instant);
    const palm = context.rigs.get(id)?.sites.get(side === "left" ? "palmLeft" : "palmRight");
    const shoulder = actor?.bones?.[Index[`${side}UpperArm`]];
    const elbow = actor?.bones?.[Index[`${side}LowerArm`]];
    const wrist = actor?.bones?.[Index[`${side}Hand`]];
    if (!actor || !palm || !shoulder || !elbow || !wrist) return null;
    const upper: number = V.distance(shoulder.worldPosition, elbow.worldPosition);
    return { origin: Rigid.preparePoint(actor.root)(shoulder.worldPosition), upper,
      reach: upper + V.distance(elbow.worldPosition, wrist.worldPosition) + V.length(palm.frame.position) };
  }
  const a = arm(pair[0]);
  const b = arm(pair[1]);
  if (!a || !b) return null;
  const line: Vector = V.subtract(b.origin, a.origin);
  const length: number = V.length(line);
  const across: Vector = V.cross(UP, line);
  if (V.length(across) <= 0) return null;
  const unit: Vector = V.scale(line, 1 / length);
  const total: number = a.reach + b.reach;
  // At one share of both reaches the two arms leave the same depth below the
  // line, and hanging upper arms take as much of it as they are long.
  const depth: number = Math.min(a.reach, b.reach) * Math.sqrt(Math.max(0, 1 - (length / total) ** 2));
  const drop: number = Math.min(depth, (a.upper + b.upper) / 2);
  const down: Vector = V.normalize(V.addScaled({ x: 0, y: -1, z: 0 }, unit, unit.y));
  const normal: Vector = V.scale(V.normalize(across), side === "right" ? 1 : -1);
  return {
    position: V.addScaled(V.addScaled(a.origin, unit, length * a.reach / total), down, drop),
    rotation: Rotation.aimPlane(UP, FORWARD, normal, unit, 0),
  };
}
