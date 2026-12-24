import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { MeetingFrames } from "./MeetingFrames";
import { prepareReach } from "./prepareReach";
import { segmentSocket } from "./segmentSocket";

/** Resolve a hand bearing target (skin-derived place, named body site, or world frame) and follow it through the hold. */
export function prepareThighBrace(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "bearingBear" }>["props"],
): IAutoMovieResult<IBrace, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { target, effector, start, end } = props;
  if (effector.type !== "hand" || (effector.surface ?? "palm") !== "palm" ||
      props.replaces?.length || props.load || props.margin || props.recourse?.length ||
      (props.shape && props.shape !== "flat") || !end)
    return motionFailure("motion.bear", "service", action, "a timed flat palm bearing on a measured body or world target",
      "This bearing requires a different support or body solve.", [action]);
  const side = effector.side;
  const rig = context.rigs.get(performer);
  if (!rig) return motionFailure("motion.bear", "reference", performer, "a measured body",
    "Missing bearing carrier.", [action]);
  let reachTarget = target;
  let support: Reader.IContact["support"];
  let counterpart: string | null = performer;
  if (target.type === "place") {
    if (
      target.name !== "segmentSkin" ||
      (target.entity ??
      performer) !== performer
    )
      return motionFailure("motion.bear", "service", action, "a timed flat palm on a supported body place",
        "This bearing place requires a different support or body solve.", [action]);
    const socket = segmentSocket(rig, target, action);
    if (!socket.success) return socket;
    const { bone: link, frame: transform } = socket.value;
    reachTarget = { type: "offset", of: { type: "link", link }, transform };
    support = { kind: "person", subject: performer, type: "bone", bone: link };
  } else if (target.type === "site") {
    const entity = target.entity ?? performer;
    const targetRig = context.rigs.get(entity);
    const site = targetRig?.sites.get(target.site);
    if (targetRig && site) {
      counterpart = entity;
      support =
        { kind: "person", subject: entity, type: "bone", bone: site.bone };
    } else if (context.props.sites.get(entity)?.has(target.site)) {
      counterpart = null;
      support = { kind: "prop", subject: entity, point: target.site };
    } else {
      return motionFailure(
        "motion.bear",
        "reference",
        target.site,
        "a measured body or prop site",
        "The bearing target site is missing.",
        [action, target.site],
      );
    }
  } else if (target.type === "world") {
    counterpart = null;
    support = { kind: "ground", frame: target.transform };
  } else {
    return motionFailure(
      "motion.bear",
      "service",
      action,
      "a timed flat palm on a measured site, place, or world frame",
      "This bearing requires a different support or body solve.",
      [action],
    );
  }
  const arm = prepareReach(context, meetings, row, {
    side,
    back: "end",
    elbow: props.elbow,
    stages: [
      {
        type: "goal",
        start,
        end,
        touch: true,
        goal: {
          effector,
          align: props.align ?? "contact",
          track: "live",
          target: reachTarget,
        },
      },
    ],
  });
  if (!arm.success) return arm;
  const from: number = row.instants.find(
    (item) => item.name === start,
  )!.filmSecond;
  const to: number = Math.min(
    row.interval.end,
    row.instants.find((item) => item.name === end)!.filmSecond,
  );
  return {
    success: true,
    value: {
      arm: arm.value,
      contact: from < to
        ? {
            performer,
            action,
            counterpart,
            part: `${side}Hand`,
            kind: "bear",
            start: from,
            end: to,
            support,
          }
        : undefined,
    },
  };
}

interface IBrace {
  arm: IGoalTrack;
  contact?: Reader.IContact;
}
