import {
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
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import { prepareClosingHand } from "../finger-closure/prepareClosingHand";
import { preparePinch } from "../finger-closure/preparePinch";
import type { IHumanAction } from "../human-action/IHumanAction";
import { layHand } from "../human-hand/layHand";
import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";
import { gripFrame } from "./gripFrame";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import { prepareApproach } from "./prepareApproach";
import { prepareRigidPath } from "./prepareRigidPath";

const ORIGIN: Vector = V.create(0, 0, 0);
/** A point of cloth takes the fingers from every side. */
const ANY: readonly IBodyFreedom.IMotion[] = [V.create(1, 0, 0), V.create(0, 1, 0), V.create(0, 0, 1)]
  .map((axis) => ({ type: "turn", axis, point: ORIGIN, least: -180, most: 180 }));
const { share } = Sampling.prepareMinimumJerk();

/**
 * Prepare the way of a hand that pinches one point of a cloth or a cord and takes
 * it to its stages.
 *
 * The pinch is on the point and the point says nothing of the hand's attitude, so
 * all three turns about it are open. They are open at each stage anew, and
 * between two stages the hand passes from the one attitude to the other.
 */
export function prepareMaterialGrip(
  context: ICustodyAction,
  request: Extract<IHumanAction.Part, { type: "gripOn" }>["props"],
  item: IRetainedProps["declarations"][number],
  contacts: Reader.IContact[],
  terminal: number,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { row, times, rigs, arms, base } = context;
  const { target, side, stages, release, back } = request;
  const { performer, action } = row;
  if (target.type !== "material" || target.entity === undefined) {
    return motionFailure("motion.custody", "service", target.type,
      "a soft material particle target", "The grip does not target a soft material particle.");
  }
  const prop: string = target.entity;
  const soft = item.soft;
  if (!soft || soft.type !== "textile") {
    return motionFailure("motion.custody", "service", prop,
      "a deformable textile or cord prop", "Material particle grips require a soft textile or cord.");
  }
  const particleCount = soft.columns * soft.rows;
  const { particle, anchored } = target;
  if (particle === undefined || !Number.isSafeInteger(particle) || particle < 0 || particle >= particleCount) {
    return motionFailure("motion.custody", "range", particle ?? null,
      `a particle index in [0, ${particleCount - 1}]`,
      "The requested material particle lies outside the textile grid.", ["target", "particle"]);
  }
  if (anchored && !soft.anchors?.length) {
    return motionFailure("motion.custody", "reference", prop,
      "an anchored textile or cord", "This material grip requires at least one declared anchor.", ["target", "anchored"]);
  }
  if (request.take) {
    return motionFailure("motion.custody", "parameter", prop,
      "a non-custodial material particle grip", "A soft particle grip cannot transfer rigid root custody.", ["take"]);
  }
  // The pinch is on one particle, at whatever attitude and by whatever elbow the solve finds.
  const { grip: kind, along, offset, use, place, elbow, beneath, digits, freedom, recourse, carrierRecourse, arrive } = request;
  const unread = Object.entries({ grip: kind === "precision" ? undefined : kind, along, offset, use, place, elbow,
    beneath, digits, freedom, recourse: recourse?.length || undefined,
    carrierRecourse: carrierRecourse?.length || undefined, arrive: arrive === "moving" || undefined,
  }).find(([, value]) => value !== undefined);
  if (unread) {
    return motionFailure("motion.custody", "service", unread[0], "a pinch of the material at its particle",
      "No law of the pinch reads this field.", [unread[0]]);
  }
  const start = request.start === undefined ? row.entry : times.get(request.start);
  const time = times.get(request.time);
  const end = release === undefined ? terminal : times.get(release);
  const returned = back === undefined ? end : times.get(back);
  if (start === undefined || time === undefined || end === undefined || returned === undefined ||
      start < row.interval.start || start >= time || time > row.interval.end || time > end ||
      end > returned || (back !== undefined && (release === undefined || returned <= end)) ||
      (release !== undefined && returned > row.interval.end)) {
    return motionFailure("motion.custody", "timing", request.time,
      "an ordered material approach, grasp and release", "The material grip window cannot be bound.");
  }
  if (contacts.some((c) => c.kind === "grip" && c.support.kind === "prop" &&
      c.support.subject === prop && c.support.materialParticle === particle &&
      c.start < end && time < c.end)) {
    return motionFailure("motion.custody", "conflict", particle,
      "distinct material particles for concurrent grips",
      "Another hand already grips this material particle.", ["target", "particle"]);
  }
  const socket = side === "left" ? "gripLeft" : "gripRight";
  const rig = rigs.get(performer);
  const grip = rig?.sites.get(socket);
  if (!rig || !grip || grip.bone !== `${side}Hand`) {
    return motionFailure("motion.custody", "reference", socket,
      "a measured socket on the named hand", "The hand has no registered grip frame.", ["side"]);
  }
  if (!stages?.length) {
    return motionFailure("motion.custody", "parameter", prop,
      "at least one material grip stage", "A material grip needs a spatial arrival target.", ["stages"]);
  }
  // A person pinches between the thumb and the index finger, any other rig holds at its grip.
  const measured = rig.human ? prepareClosingHand(rig, side) : null;
  if (measured && !measured.success) return measured;
  const pinch: Frame = measured ? preparePinch(measured.value).socket : grip.frame;
  /** From the pinch to the grip frame that the arm's track is stated in. */
  const toGrip: Frame = Rigid.prepareRelative(pinch)(grip.frame);

  const keys: IFrameKey[] = [];
  const attitudes: { readonly start: number; end: number; readonly motions: readonly IBodyFreedom.IMotion[] }[] = [];
  for (const [index, stage] of stages.entries()) {
    if (stage.type !== "goal") {
      return motionFailure("motion.custody", "service", stage.type,
        "a hand goal stage", "Material grips support hand goal stages.", ["stages", index]);
    }
    const { effector, target: goalTarget } = stage.goal;
    if (effector.type !== "hand" || effector.side !== side || (effector.surface ?? "grip") !== "grip") {
      return motionFailure("motion.custody", "conflict", side,
        "a grip effector on the same hand", "The stage effector does not match the gripping hand.", ["stages", index]);
    }
    const goal = stage.goal;
    const ignored = (["approach", "setback", "retreat", "freedom", "tolerance", "margin", "delay"] as const)
      .find((field) => goal[field] !== undefined) ?? (goal.track === "live" ? "track" : undefined);
    if (ignored) {
      return motionFailure("motion.custody", "service", ignored, "a place of the particle, read once",
        "No law of the material stage reads this field.", ["stages", index, "goal", ignored]);
    }
    const stageTime = times.get(stage.start);
    const stageEnd = stage.end === undefined ? stageTime : times.get(stage.end);
    if (stageTime === undefined || stageEnd === undefined || stageTime > stageEnd ||
        stageTime < time || stageEnd > end || (keys.length > 0 && stageTime <= keys.at(-1)!.time)) {
      return motionFailure("motion.custody", "timing", stage.start,
        "ordered stage instants inside the grip window",
        "The material stage lies outside the grip window or out of order.", ["stages", index]);
    }
    const actor = base(performer, { filmSecond: stageTime });
    if (!actor) {
      return motionFailure("motion.custody", "reference", performer,
        "a posed performer at the material stage", "The performer has no base pose at this instant.", ["stages", index]);
    }
    const resolved = context.resolve(goalTarget, item.frame, prop, actor, stageTime);
    if (!resolved.success) return resolved;
    const { position, rotation }: Frame = goal.offset
      ? Rigid.prepareCompose(resolved.value)(goal.offset) : resolved.value;
    const { hand, free } = layHand({ context, rig, owner: actor, side, surface: pinch,
      keys: [{ time: stageTime, pose: { position, rotation: Q.identity() } }],
      arrangements: [{ socket: { position: ORIGIN, rotation }, motions: rig.human ? ANY : [] }] });
    const pose: Frame = { position, rotation: Q.multiply(hand.rotation, pinch.rotation) };
    keys.push({ time: stageTime, pose });
    if (stageEnd > stageTime) keys.push({ time: stageEnd, pose });
    attitudes.push({ start: stageTime, end: stageEnd, motions: free });
  }
  if (keys[0]!.time !== time) {
    return motionFailure("motion.custody", "timing", request.time,
      "an arrival stage at the grasp instant", "The first material stage must start at the grasp instant.");
  }
  // The hand stays at its last stage until it lets go.
  const last = attitudes.at(-1)!;
  if (last.end < end) {
    keys.push({ time: end, pose: keys.at(-1)!.pose });
    last.end = end;
  }
  /** What the point leaves open at an instant: the turns of the stage it is at, or of the two it is between. */
  const open = (second: number, left: number): IBodyFreedom[] => {
    const after: number = attitudes.findIndex((stage) => second <= stage.end);
    const next: number = after < 0 ? attitudes.length - 1 : after;
    const { start: at } = attitudes[next]!;
    const from = second < at ? attitudes[next - 1] : undefined;
    const u: number = from ? share((second - from.end) / (at - from.end)) : 1;
    const of = (index: number, amount: number): IBodyFreedom[] => amount > 0 && attitudes[index]!.motions.length
      ? [{ id: `pinch/${performer}/${side}/${action}/${time}/${index}`, share: amount, motions: attitudes[index]!.motions }] : [];
    return [...from ? of(next - 1, (1 - u) * left) : [], ...of(next, u * left)];
  };
  const seen = (frame: Frame): Frame => Rigid.prepareCompose(frame)(toGrip);
  const approached = prepareApproach(context, side, start, time, seen(keys[0]!.pose), undefined, undefined,
    { free: open(time, 1), span: null, on: null });
  if (!approached.success) return approached;
  if (time < end) {
    const read = prepareRigidPath(keys);
    if (!read) {
      return motionFailure("motion.custody", "timing", prop,
        "a valid material stroke path", "The material stages have no valid time span.");
    }
    arms.push({
      performer, side, action, start: time, end, kept: attitudes.map((stage) => ({ start: stage.start, end: stage.end })),
      terms: ({ filmSecond }) => ({ free: open(filmSecond, 1), span: null, on: null }),
      at: (instant) => seen(read(instant.filmSecond)),
    });
    contacts.push({
      performer, action,
      part: side === "left" ? "leftHand" : "rightHand",
      kind: "grip", counterpart: prop,
      start: time, end,
      support: { kind: "prop", subject: prop, materialParticle: particle, carries: false },
    });
  }
  if (back !== undefined && returned > end) {
    const exitOwner = base(performer, { filmSecond: returned, side: "left" });
    const exitGrip = exitOwner && gripFrame(rigs, exitOwner, side);
    if (!exitOwner || !exitGrip) {
      return motionFailure("motion.custody", "reference", back,
        "a return posture after material release", "The return frame is missing.");
    }
    const withdraw = prepareRigidPath([
      { time: end, pose: seen(keys.at(-1)!.pose) },
      { time: returned, pose: exitGrip },
    ])!;
    arms.push({
      performer, side, action, start: end, end: returned, kept: [{ start: end, end }],
      terms: ({ filmSecond }) => ({ span: null, on: null,
        free: open(end, 1 - share((filmSecond - end) / (returned - end))) }),
      at: (instant) => withdraw(instant.filmSecond),
    });
  }
  return { success: true, value: null };
}
