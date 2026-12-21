import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { MeetingFrames } from "./MeetingFrames";
import { prepareReach } from "./prepareReach";
import { thighSocket } from "./thighSocket";

interface IBrace {
  arm: IGoalTrack;
  contact?: Reader.IContact;
}

/** Resolve the skin once in the thigh frame and follow it throughout the hold. */
export function prepareThighBrace(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "bearingBear" }>["props"],
): IAutoMovieResult<IBrace, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { target, effector, start, end } = props;
  if (target.type !== "place" || target.name !== "aboveKnee" || !target.side || target.normal === "up" ||
      effector.type !== "hand" || effector.side !== target.side || (effector.surface ?? "palm") !== "palm" ||
      props.replaces?.length || props.load || props.margin || props.recourse?.length ||
      (props.shape && props.shape !== "flat") || !end)
    return motionFailure("motion.bear", "service", action, "a timed flat palm on its own thigh",
      "This bearing requires a different support or body solve.", [action]);
  const side = target.side;
  const rig = context.rigs.get(performer);
  if (!rig) return motionFailure("motion.bear", "reference", performer, "a measured body",
    "Missing thigh carrier.", [action]);
  const socket = thighSocket(rig, side, action);
  if (!socket.success) return socket;
  const { bone: link, frame: transform } = socket.value;
  const arm = prepareReach(context, meetings, row, {
    side, back: "end", elbow: props.elbow, stages: [{ type: "goal", start, end, touch: true, goal: {
      effector, align: props.align ?? "contact", track: "live",
      target: { type: "offset", of: { type: "link", link }, transform },
    } }],
  });
  if (!arm.success) return arm;
  const from: number = row.instants.find((item) => item.name === start)!.filmSecond;
  const to: number = Math.min(row.interval.end, row.instants.find((item) => item.name === end)!.filmSecond);
  return { success: true, value: { arm: arm.value, contact: from < to ? {
    performer, action, counterpart: performer, part: `${side}Hand`, kind: "bear", start: from, end: to,
    support: { kind: "person", subject: performer, type: "bone", bone: link },
  } : undefined } };
}
