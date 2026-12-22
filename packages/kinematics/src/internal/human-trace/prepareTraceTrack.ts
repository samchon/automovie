import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionHumanHand,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IBodyMount } from "../body-solve/IBodyMount";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IContactMotions } from "../human-goals/IContactMotions";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { targetMount } from "../human-goals/targetMount";
import { elbowBend } from "../human-hand/elbowBend";
import { handSurface } from "../human-hand/handSurface";
import { layHand } from "../human-hand/layHand";
import { prepareHandVisit } from "../human-hand/prepareHandVisit";
import { shapedHand } from "../human-hand/shapedHand";
import { heldMaterial } from "../human-held-reach/heldMaterial";
import { motionFailure } from "../motion/motionFailure";
import { prepareTracePath } from "./prepareTracePath";
import type { TraceEntry } from "./TraceEntry";
import { traceCircle } from "./traceCircle";
import { traceContact } from "./traceContact";
import { traceFrame } from "./traceFrame";

interface ITraceTrack {
  readonly arm: IGoalTrack;
  readonly contacts: readonly Reader.IContact[];
}

const ORIGIN: Vector = V.create(0, 0, 0);
const UP: Vector = V.create(0, 1, 0);
/** Half a turn about the surface's tangent sets one surface against another. */
const OPPOSED: Rotation = { x: 0, y: 0, z: 1, w: 0 };

/**
 * Prepare the way of a hand, or of a tool in it, along a declared path.
 *
 * A tool is at the beginning of the path when the trace starts and keeps the
 * attitude to the path that it has there. A surface of a hand lies against the
 * path. It comes from where the hand is and goes home afterwards.
 *
 * @param entered The performer at an instant, with everything that earlier passes have bound.
 * @param before The traces of this pass that are already prepared.
 * @param shape The fingers of a bare hand while it follows the path, as the body has them when absent.
 * @returns The way, null where the action is cut before it begins.
 */
export function prepareTraceTrack(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "traceAlong" }>["props"],
  entered: TraceEntry,
  before: readonly IGoalTrack[],
  shape?: IAutoMovieMotionHumanHand.Shape,
): Result<ITraceTrack | null, Finding, null> {
  const { performer, action, interval } = row;
  const { effector, frame } = props;
  if (effector.type !== "held" && effector.type !== "hand")
    return motionFailure("motion.trace", "service", effector.type, "a hand surface or a tool in a hand",
      "Another part of the body follows a path only as the goal of its own limb.", [action, "effector"]);
  const start: number | undefined = row.instants.find(({ name }) => name === props.start)?.filmSecond;
  if (start === undefined) return motionFailure("motion.trace", "timing", props.start, "a placed opening instant",
    "The trace has no beginning.", [action, "start"]);
  if (start > interval.end) return { success: true, value: null };

  const prop: string | null = effector.type === "held" ? effector.prop : null;
  const hold: Reader.ICustody | undefined = prop === null ? undefined : context.custody?.find((item) =>
    item.prop === prop && item.carrier === performer && (item.site === "gripLeft" || item.site === "gripRight") &&
    item.interval.start <= start && (item.interval.end > start || item.interval.end === interval.end));
  if (prop !== null && !hold)
    return motionFailure("motion.trace", "reference", prop, "a tool held by the performer at entry",
      "The trace has no entered grip.", [action, props.start, "effector", "prop"]);
  const side: AutoMovieHumanSide = effector.type === "hand" ? effector.side : hold!.site === "gripLeft" ? "left" : "right";

  const limb = `${side}Arm` as const;
  const wristOf = (actor: Reader.ISubject): Frame | undefined => {
    const bone = actor.bones?.[Index[`${side}Hand`]];
    return bone && Rigid.prepareCompose(actor.root)(Rigid.bone(bone));
  };
  /** The performer at an instant, and the hand where an earlier trace of this pass leaves it. */
  const enter = (second: number): Result<{ owner: Reader.ISubject; wrist: Frame }, Finding, null> => {
    const instant: Reader.IInstant = { filmSecond: second, side: hold && hold.interval.start < second ? "left" : "right" };
    const owner = entered(performer, instant);
    if (owner && "success" in owner) return owner;
    let wrist: Frame | undefined = owner && wristOf(owner);
    const prior: IGoalTrack | undefined = before.find((track) => track.performer === performer && track.limb === limb &&
      track.start < second && second <= track.end);
    if (owner && prior) {
      const goal = prior.at({ filmSecond: second, side: "left" }, owner);
      if (!goal.success) return goal;
      if (goal.value?.rotation) wrist = { position: goal.value.point, rotation: goal.value.rotation };
    }
    return owner && wrist ? { success: true, value: { owner, wrist } }
      : motionFailure("motion.trace", "reference", performer, "a posed wrist at trace entry",
        "The trace cannot recover the attitude it enters in.", [action, props.start]);
  };
  const entry = enter(start);
  if (!entry.success) return entry;
  const carrier = traceFrame({ context, row, side, prop, target: frame, start, end: Math.max(start, interval.end) });
  if (!carrier.success) return carrier;
  const resolve = carrier.value;
  const traced = prepareTracePath(row, props, (second) => {
    if (props.path.type !== "circle") return motionFailure("motion.trace", "reference", action, "a circle", "The path is no circle.");
    const centre = resolve({ filmSecond: second }, entry.value.owner);
    return centre.success ? traceCircle(context, row, props.path, centre.value, { filmSecond: second }, entry.value.owner) : centre;
  });
  if (!traced.success) return traced;
  const path = traced.value;
  const shown = (at: Frame, point: Vector): Frame => ({ position: Rigid.preparePoint(at)(point), rotation: at.rotation });

  let limits: Goal["limits"];
  if (path.touch) {
    let bound: number = Film.FILM_SITE;
    for (const { key, source, value, unit } of row.defaults) {
      if (key !== "contact.touch") continue;
      if (source.type === "provisional" || !(source.type === "cited" ? source.citation : source.formula).trim())
        return motionFailure("motion.trace", "service", key, "a sourced touch distance",
          "The material contact tolerance lacks evidence.", [action, key]);
      if (unit !== "m" || typeof value !== "number" || value < 0 || value === Infinity)
        return motionFailure("motion.trace", "range", key, "a nonnegative distance in metres",
          "The material contact tolerance is invalid.", [action, key]);
      bound = Math.min(bound, value);
    }
    limits = [{ contact: ORIGIN, bound }];
  }

  /** What follows the path, in the hand bone, and the hand bone in the frame of the path about that point. */
  let material: Frame;
  let laid: Frame;
  let free: readonly IBodyFreedom.IMotion[] = [];
  /** When the hand sets out, which for a tool is when it is already there. */
  let from: number = start;
  let origin: Frame = entry.value.wrist;
  if (effector.type === "held") {
    const until: number = Math.min(path.end, interval.end);
    const measured = heldMaterial(context, row, side, { type: "goal", start: props.start, goal: { effector, target: frame } }, start, until);
    if (!measured.success) return measured;
    material = measured.value;
    const opening = resolve({ filmSecond: start, side: "right" }, entry.value.owner);
    if (!opening.success) return opening;
    // Drake a09e1934 math/rigid_transform.h:738-744,760-769,809-817 and
    // math/test/rigid_transform_test.cc:446-472. A rigid grip keeps the turn from
    // wrist to tip, so the wrist's turn on the path carries the tool's own.
    const rotation: Rotation = Q.multiply(Q.inverse(opening.value.rotation), origin.rotation);
    laid = { position: V.scale(Q.rotateVector(rotation, material.position), -1), rotation };
    if (props.contact) {
      const open = traceContact({ context, row, contact: props.contact, frame, path: opening.value, surface: material,
        laid: Q.multiply(origin.rotation, material.rotation), instant: { filmSecond: start }, owner: entry.value.owner });
      if (!open.success) return open;
      // The tool already lies at the turn it was entered in, wherever the reference would have it.
      free = open.value.motions.map((motion) => ({ ...motion, least: motion.least - open.value.bias, most: motion.most - open.value.bias }));
    }
  } else {
    const rig = context.rigs.get(performer);
    const beneath: Reader.ISubject | undefined = context.base(performer, { filmSecond: path.start });
    const owner: Reader.ISubject | undefined = rig && beneath && shape ? shapedHand(rig, beneath, side, shape) : beneath;
    const surface: Frame | null = rig && owner ? handSurface(rig, owner, side, effector.surface) : null;
    if (!rig || !owner || !surface) return motionFailure("motion.trace", "reference", effector.surface ?? "palm",
      "a measured surface of a posed hand", "The hand has nothing measured to follow the path with.", [action, "effector"]);
    material = surface;
    const met = resolve({ filmSecond: path.start }, owner);
    if (!met.success) return met;
    let open: IContactMotions | null = null;
    if (props.contact) {
      const read = traceContact({ context, row, contact: props.contact, frame, path: met.value,
        surface: { position: ORIGIN, rotation: Q.identity() }, laid: Q.multiply(met.value.rotation, OPPOSED),
        instant: { filmSecond: path.start }, owner });
      if (!read.success) return read;
      open = read.value;
    }
    const keys: { time: number; pose: Frame }[] = [];
    for (const { time, point } of path.marks) {
      const actor = context.base(performer, { filmSecond: time, side: time > path.start ? "left" : "right" });
      const at = actor && resolve({ filmSecond: time, side: time > path.start ? "left" : "right" }, actor);
      if (at && !at.success) return at;
      if (at) keys.push({ time, pose: shown(at.value, point) });
    }
    // Without a declared contact the surface lies flat and may turn on the path.
    // The finger of a pad also rises from the surface, until it stands on its tip.
    const spin: IBodyFreedom.IMotion = { type: "turn", axis: UP, point: ORIGIN, least: -180, most: 180 };
    const rise: IBodyFreedom.IMotion = { type: "turn", axis: V.create(1, 0, 0), point: ORIGIN, least: 0, most: 90 };
    const arrangement = open ? {
      socket: { position: ORIGIN, rotation: Q.multiply(OPPOSED, Q.prepareAxisAngle(open.axis)(-open.bias)) },
      motions: open.motions.map((motion) => ({ ...motion, axis: Q.rotateVector(OPPOSED, open.axis) })),
    } : { socket: { position: ORIGIN, rotation: OPPOSED },
      motions: effector.surface?.endsWith("Pad") ? [spin, rise] : [spin] };
    const lying = layHand({ context, rig, owner, side, surface: material, arrangements: [arrangement], keys });
    laid = lying.hand;
    free = lying.free;
    // A path that is followed from the very beginning leaves the time before the trace for the way there.
    from = path.start > start ? start : row.entry;
    if (from < start) {
      const earlier = enter(from);
      if (!earlier.success) return earlier;
      origin = earlier.value.wrist;
    }
  }
  if (limits) limits = limits.map(({ bound }) => ({ contact: material.position, bound }));

  if (from === path.start) {
    const opening = resolve({ filmSecond: from, side: "right" }, entry.value.owner);
    if (!opening.success) return opening;
    const miss: number = V.distance(Rigid.preparePoint(origin)(material.position), Rigid.preparePoint(opening.value)(path.at(from)));
    if (miss > Film.FILM_SITE) return motionFailure("motion.trace", "contact", miss, "the entered material site at the first vertex",
      "The effector would jump to the start of the trace.", [action, "path", "points", 0]);
  }
  let source: Target = frame;
  while (source.type === "offset" || source.type === "extended" || source.type === "proportional") source = source.of;
  /** What carries the path. A held prop is carried by the hand that holds it, whichever of its points is meant. */
  const carrying: Target = source.type === "held" ? { type: "site", entity: source.prop, site: "" } : source;
  const mount = (instant: Reader.IInstant): IBodyMount | null => targetMount(context, carrying, instant, performer);
  const release: number = Math.max(path.start, Math.min(path.end, interval.end));
  // A trace that lasts longer than its path is the time in which the hand goes home.
  const closing: number | undefined = row.instants.find(({ name }) => name === props.end)?.filmSecond;
  const home: number = closing !== undefined && release < closing ? Math.min(closing, interval.end) : interval.end;
  const visit = prepareHandVisit({
    context, side, held: prop ?? undefined, entered: origin,
    // A tool stays in the hand after its path and is moved by whatever follows.
    row: prop === null ? row : { performer, action, interval: { start: interval.start, end: Math.min(release, interval.end) } },
    start: from, arrival: path.start, release, back: prop === null && release < interval.end ? home : null,
    stops: path.corners.filter((time) => time < release),
    contact: () => material.position, free: () => ({ share: 1, motions: free }), on: mount,
    bend: (instant, actor, wrist) => elbowBend(context, props.elbow, side, instant, actor, wrist.position),
    place(instant, actor) {
      const live = resolve(instant, actor);
      return live.success ? Rigid.prepareCompose(shown(live.value, path.at(instant.filmSecond)))(laid) : null;
    },
  });
  if (!visit.success) return visit;
  const { touch } = path;
  const arm: IGoalTrack = !touch ? visit.value : { ...visit.value, at(instant, actor) {
    const goal = visit.value.at(instant, actor);
    return goal.success && goal.value && touch[0] <= instant.filmSecond && instant.filmSecond <= touch[1]
      ? { success: true, value: { ...goal.value, touch: true, limits } } : goal;
  } };
  return { success: true, value: { arm, contacts: prop === null && touch ? resting(touch) : [] } };

  /** A tool's grip is published by its custody. A bare hand rests on what carries the path. */
  function resting([first, last]: readonly [number, number]): Reader.IContact[] {
    const end: number = Math.min(last, interval.end);
    if (first >= end || source.type !== "site") return [];
    const entity: string = source.entity ?? performer;
    const bone = context.actors.has(entity) ? mount({ filmSecond: first })?.bone : undefined;
    const support: Reader.IContact["support"] | null = bone ? { kind: "person", subject: entity, type: "bone", bone }
      : context.declarations.has(entity) ? { kind: "prop", subject: entity, point: source.site, carries: false } : null;
    return support ? [{ performer, action, start: first, end, part: `${side}Hand`, kind: "bear", load: 0,
      counterpart: entity === performer ? null : entity, support,
      ...(effector.type === "hand" && (effector.surface ?? "palm") === "palm"
        ? { region: side === "left" ? "palmLeft" as const : "palmRight" as const } : {}) }] : [];
  }
}
