import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IFrameKey } from "../human-custody/IFrameKey";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { MeetingFrames } from "../human-goals/MeetingFrames";
import { prepareHandStage } from "../human-goals/prepareHandStage";
import { targetMount } from "../human-goals/targetMount";
import { motionFailure } from "../motion/motionFailure";
import type { IStage } from "../performance/IStage";
import { refuseAction } from "../performance/refuseAction";
import { prepareFreeMechanism } from "./prepareFreeMechanism";
import { prepareHandVisit } from "./prepareHandVisit";
import { selectDriveGrip } from "./selectDriveGrip";

interface IGripDrive {
  arm: IGoalTrack;
  contacts: readonly Reader.IContact[];
}

/**
 * Prepare the way of a hand that works a mechanism.
 *
 * The mechanism moves by itself, on its own drive. The hand is where its working
 * part is, from when it takes hold until it lets go.
 *
 * @returns The way of the hand, null where the action is refused.
 */
export function prepareGripDrive(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "gripDrive" }>["props"],
): IStage<IGripDrive | null> {
  const drive = bindDrive(context, meetings, row, props);
  return drive.success ? { value: drive.value, refusals: [] } : { value: null, refusals: [refuseAction(row, drive.errors)] };
}

function bindDrive(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "gripDrive" }>["props"],
): IAutoMovieResult<IGripDrive, IAutoMovieCompilerFinding, null> {
  const { target, mechanism, effector, time, driveStart = time, holdEnd = "end", release = holdEnd } = props;
  const { performer, action } = row;
  const { side } = effector;
  const gripping: boolean = effector.surface === "grip";
  const times: ReadonlyMap<string, number> = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const start: number | undefined = props.start === undefined ? row.entry : times.get(props.start);
  const close: number | undefined = times.get(time);
  const open: number | undefined = times.get(release);
  const back: number | undefined = props.end === undefined ? undefined : times.get(props.end);
  if (start === undefined || close === undefined || open === undefined || close >= open ||
      (props.end !== undefined && back === undefined))
    return motionFailure("motion.grip", "timing", release, "an ordered grip interval",
      "The grip must close before it opens.", ["release"]);
  const stop: number = Math.min(open, row.interval.end);
  if (close < stop && context.custody?.some((item) => item.carrier === performer && item.bone === `${side}Hand` &&
      item.interval.start < stop && item.interval.end > close))
    return motionFailure("motion.grip", "conflict", side, "a free operating hand",
      "The hand already carries a prop during this grip.", ["effector", "side"]);

  const owner: Reader.ISubject | undefined = context.base(performer, { filmSecond: close });
  const rig = context.rigs.get(performer);
  if (!owner || !rig) return motionFailure("motion.grip", "reference", performer, "a posed performer at the grip",
    "The hand has no measured body.", [action, side]);
  const from: number | undefined = times.get(driveStart);
  const to: number | undefined = times.get(holdEnd);
  let prop: string | null = null;
  let frameAt: (instant: Reader.IInstant, actor: Reader.ISubject) => ReturnType<typeof goalFrame>;
  if (target.type === "site" && target.entity !== undefined && context.props.drives?.has(target.entity)) {
    prop = target.entity;
    // The site of a joint is where its travel has brought it, so nothing is added here.
    frameAt = (instant, actor) => goalFrame(context, target, instant, actor);
  } else if (target.type === "world" && (mechanism.type === "slide" || mechanism.type === "press" ||
      mechanism.type === "turn" || mechanism.type === "swing")) {
    if (from === undefined || to === undefined || close > from || from >= to || to > open)
      return motionFailure("motion.grip", "timing", holdEnd, "a positive stroke within the grip",
        "The hand must finish its stroke before release.", ["holdEnd"]);
    if (props.profile || props.speed !== undefined)
      return motionFailure("motion.grip", "service", action, "a scheduled minimum-jerk stroke",
        "This stroke requires a profile or pace binding.", ["mechanism"]);
    const hinge = mechanism.type === "swing" && mechanism.hinge
      ? goalFrame(context, mechanism.hinge, { filmSecond: close }, owner) : null;
    if (hinge && !hinge.success) return hinge;
    const free = prepareFreeMechanism(mechanism, target.transform, hinge && hinge.value, { start: from, end: to });
    if (!free.success) return free;
    frameAt = ({ filmSecond }) => ({ success: true, value: free.value(Math.max(from, Math.min(to, filmSecond))) });
  } else return motionFailure("motion.grip", "reference", action, "a site on a driven prop",
    "No articulation carries this target.", ["target"]);

  // The contact's place on the hand and its precision are those of a reach onto the target.
  const stage = prepareHandStage(context, meetings, row, side, { type: "goal", start: time, end: release, touch: true,
    goal: { effector, target, align: gripping ? "frame" : "contact", track: "live" } }, close, stop, start);
  if (!stage.success) return stage;
  const { contact, limits, material } = stage.value;
  if (!material || !contact) return motionFailure("motion.grip", "reference", effector.surface ?? "palm", "a measured hand surface",
    "The operating surface has no place on the hand.", ["effector", "surface"]);

  let hand: Frame;
  let free: readonly IBodyFreedom.IMotion[];
  if (gripping) {
    // The part stands still at both ends of its stroke and is fastest at the middle.
    const instants: ReadonlySet<number> = new Set([close,
      ...from !== undefined && to !== undefined && from < to ? [from, (from + to) / 2, to] : [], stop]);
    const keys: IFrameKey[] = [];
    for (const second of instants) {
      if (second < close || second > stop) continue;
      const instant: Reader.IInstant = { filmSecond: second, side: second === close ? "right" : "left" };
      const actor: Reader.ISubject = context.base(performer, instant) ?? owner;
      const frame = frameAt(instant, actor);
      if (!frame.success) return frame;
      keys.push({ time: second, pose: frame.value });
    }
    const choice = selectDriveGrip({ context, rig, owner, side, keys,
      target: target.type === "site" && prop !== null
        ? { prop, id: target.site, radius: context.props.drives?.crankRadius(prop, target.site) } : null,
      site: prop === null || target.type !== "site" ? undefined
        : context.props.participants?.get(prop)?.affordances?.find(({ id }) => id === target.site) });
    if (!choice.success) return choice;
    ({ hand, free } = choice.value);
  } else {
    // The surface lies on the part, facing it, and may turn on it.
    hand = Rigid.prepareParent(material)({ position: V.create(0, 0, 0), rotation: { x: 0, y: 0, z: 1, w: 0 } });
    free = [{ type: "turn", axis: Q.rotateVector(material.rotation, V.create(0, 1, 0)), point: contact, least: -180, most: 180 }];
  }
  const visit = prepareHandVisit({
    context, row, side, start, arrival: close, release: Math.max(close, stop),
    back: back === undefined || open >= row.interval.end ? null : back, contact: () => contact, limits,
    free: () => ({ share: 1, motions: free }),
    on: (instant) => targetMount(context, target, instant, performer),
    place(instant, actor) {
      const frame = frameAt(instant, actor);
      return frame.success ? Rigid.prepareCompose(frame.value)(hand) : null;
    },
  });
  if (!visit.success) return visit;
  return { success: true, value: { arm: visit.value, contacts: target.type === "site" && prop !== null && close < stop ? [{
    performer, action, start: close, end: stop, counterpart: prop,
    ...(gripping ? { kind: "grip" as const } : { kind: "bear" as const, load: 0 }),
    part: `${side}Hand`, support: { kind: "prop", subject: prop, point: target.site, carries: false },
  }] : [] } };
}
