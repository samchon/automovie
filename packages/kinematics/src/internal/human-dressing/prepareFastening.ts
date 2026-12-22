import {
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

import { prepareClosingHand } from "../finger-closure/prepareClosingHand";
import { preparePinch } from "../finger-closure/preparePinch";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IFrameKey } from "../human-custody/IFrameKey";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { targetMount } from "../human-goals/targetMount";
import { layHand } from "../human-hand/layHand";
import { prepareHandVisit } from "../human-hand/prepareHandVisit";
import { motionFailure } from "../motion/motionFailure";

/**
 * Prepare the way of a hand that draws the pull of a zip or puts a button through
 * its hole.
 *
 * The slider moves by itself, on its own drive. The thumb is on the first face of
 * the pull and the index finger on the opposite one, from when the pinch closes
 * until the fastener is through. The pads lie flat on faces that look the same
 * from every side, so the hand may stand at any turn about their normal.
 */
export function prepareFastening(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "handFasten" }>["props"],
): IAutoMovieResult<{ readonly arm: IGoalTrack; readonly contact: Reader.IContact | null }, IAutoMovieCompilerFinding, null> {
  const { fastener, side } = props;
  const { performer, action, interval } = row;
  const thumb = fastener.type === "zip" ? fastener.pull[0] : fastener.button;
  const drives = context.props.drives;
  const prop: string | undefined = thumb.entity;
  const opposite: Frame | undefined = prop === undefined ? undefined : drives?.opposite?.(prop, thumb.site);
  if (props.steady || prop === undefined || !drives?.has(prop) || (fastener.type !== "zip" && !opposite))
    return motionFailure("motion.dressing", "service", fastener.type, "opposed contact surfaces and a driven fastening mechanism",
      "Rigid site frames cannot establish a pinch or change the closure.", ["fastener"]);
  const times: ReadonlyMap<string, number> = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const start: number | undefined = times.get(props.start);
  const close: number | undefined = times.get(props.time);
  const open: number | undefined = times.get(props.holdEnd);
  const back: number | undefined = props.end === undefined ? undefined : times.get(props.end);
  if (start === undefined || close === undefined || open === undefined || close >= open || close > interval.end ||
      (props.end !== undefined && back === undefined))
    return motionFailure("motion.dressing", "timing", action, "ordered instants of the pinch",
      "The pinch must close inside the action, before it opens.", ["time"]);
  const stop: number = Math.min(open, interval.end);
  const owner: Reader.ISubject | undefined = context.base(performer, { filmSecond: close });
  const rig = context.rigs.get(performer);
  if (!owner || !rig) return motionFailure("motion.dressing", "reference", performer, "a posed performer at the pinch",
    "The hand has no measured body.", ["side"]);
  const measured = prepareClosingHand(rig, side);
  if (!measured.success) return measured;
  const { socket } = preparePinch(measured.value);

  // Custody is prepared before the general carrier reader exists. A fixed drive
  // already has its root and its complete travel.
  const placed: IGoalContext = { ...context, props: { ...context.props,
    carrier: (id, site, instant, actor) => context.declarations.get(id)?.fixed
      ? drives.at(id, site, instant) : context.props.carrier?.(id, site, instant, actor) } };
  /** The index finger's face, looking to the thumb. */
  const face = (instant: Reader.IInstant, actor: Reader.ISubject): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> => {
    const near = goalFrame(placed, thumb, instant, actor);
    if (!near.success) return near;
    const far = fastener.type === "zip" ? goalFrame(placed, fastener.pull[1], instant, actor)
      : { success: true, value: Rigid.prepareCompose(near.value)(opposite!) } as const;
    return far.success ? { success: true, value: { position: far.value.position, rotation: near.value.rotation } } : far;
  };
  const keys: IFrameKey[] = [];
  for (const second of new Set([close, (close + stop) / 2, stop])) {
    const instant: Reader.IInstant = { filmSecond: second, side: second === close ? "right" : "left" };
    const frame = face(instant, context.base(performer, instant) ?? owner);
    if (!frame.success) return frame;
    keys.push({ time: second, pose: frame.value });
  }
  const { hand, free } = layHand({ context, rig, owner, side, keys, surface: socket, arrangements: [{
    socket: { position: V.create(0, 0, 0), rotation: Q.identity() },
    motions: [{ type: "turn", axis: V.create(0, 1, 0), point: V.create(0, 0, 0), least: -180, most: 180 }] }] });
  const visit = prepareHandVisit({
    context, row, side, start, arrival: close, release: stop,
    back: back === undefined || open >= interval.end ? null : back,
    contact: () => socket.position, free: () => ({ share: 1, motions: free }),
    on: (instant) => targetMount(context, thumb, instant, performer),
    place(instant, actor) {
      const frame = face(instant, actor);
      return frame.success ? Rigid.prepareCompose(frame.value)(hand) : null;
    },
  });
  if (!visit.success) return visit;
  return { success: true, value: { arm: visit.value, contact: close < stop ? {
    performer, action, counterpart: prop, start: close, end: stop, part: `${side}Hand`, kind: "grip",
    support: { kind: "prop", subject: prop, point: thumb.site, carries: false },
  } : null } };
}
