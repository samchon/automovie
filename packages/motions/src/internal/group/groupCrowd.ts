import type {
  IAutoMovieMotionHumanCrowd,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanGroup,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { steer as humanCrowdSteer } from "../gait-admission/human-crowd/steer";

/**
 * Steer members to their goals around one another and fixed obstacles.
 */
export function groupCrowd(
  props: IAutoMovieMotionHumanGroup.ICrowd,
): IAutoMovieMotionHumanGroup.ICrowdResult {
  if (props.end <= props.start)
    return {
      success: false,
      kind: "parameter",
      axis: "end",
      value: props.end,
      feasible: { kind: "range", minimum: props.start, maximum: Infinity, unit: "s", open: "minimum" },
      reason: "steering needs a positive time window",
      fix: "end the pass after its start",
    };
  if (
    props.goals.length !== props.ensemble.members.length ||
    props.ensemble.members.some((member): boolean => !props.goals[member.index]?.length)
  )
    return {
      success: false,
      kind: "parameter",
      axis: "goals",
      value: props.goals,
      feasible: null,
      reason: "every member needs a nonempty goal list",
      fix: "give each member one or more goals, in member order",
    };
  const { mood, panic }: IAutoMovieMotionHumanGroup.ICrowd = props;
  if (mood === "panic" && panic === undefined)
    return {
      success: false,
      kind: "parameter",
      axis: "mood",
      value: mood,
      feasible: { kind: "alternatives", values: ["calm"] },
      reason: "panic needs an authored shoulder-disc response",
      fix: "give the pressure law in panic or use calm steering",
    };
  if (panic !== undefined && mood !== "panic")
    return {
      success: false,
      kind: "parameter",
      axis: "mood",
      value: mood,
      feasible: { kind: "alternatives", values: ["panic"] },
      reason: "a pressure law needs panic steering",
      fix: "set mood to panic or omit the pressure law",
    };
  if (panic !== undefined && (props.groups?.length ?? 0) > 0)
    return {
      success: false,
      kind: "parameter",
      axis: "groups",
      value: props.groups,
      feasible: null,
      reason: "a pressure law needs one steering disc per member",
      fix: "omit groups when steering with a pressure law",
    };
  const request: IAutoMovieMotionHumanCrowd.IRequest = {
    goals: (member: IAutoMovieMotionHumanEnsemble.IMember): readonly IAutoMovieVector3[] =>
      props.goals[member.index]!,
    gait: props.gait,
    start: props.start,
    end: props.end,
    ...(props.latency === undefined ? {} : { latency: props.latency }),
    ...(props.obstacles === undefined ? {} : { obstacles: props.obstacles }),
    ...(props.groups === undefined ? {} : { groups: props.groups }),
    ...(panic === undefined ? {} : { panic }),
  };
  try {
    if (panic !== undefined) {
      AutoMovieMotionHumanRefusal.Bound.least(
        "panic.body",
        panic.body,
        0,
        "s^-2",
      );
      AutoMovieMotionHumanRefusal.Bound.least(
        "panic.friction",
        panic.friction,
        0,
        "(m s)^-1",
      );
      AutoMovieMotionHumanRefusal.Bound.above(
        "panic.speed",
        panic.speed,
        0,
        "m/s",
      );
    }
    return { success: true, ...humanCrowdSteer(props.ensemble, request) };
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}
