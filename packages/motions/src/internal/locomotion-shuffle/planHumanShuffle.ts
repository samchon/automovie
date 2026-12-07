import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { admitHumanShuffle } from "../action-admission/admitHumanShuffle";
import { admitHumanShuffleClock } from "../action-admission/admitHumanShuffleClock";
import type { IHumanShuffle } from "./IHumanShuffle";
import type { IHumanShuffleSpan } from "./IHumanShuffleSpan";
import { chooseHumanShuffleFirst } from "./chooseHumanShuffleFirst";

/**
 * The steps a command asks for, as choices and seconds, admitted before any
 * foot is placed.
 */
export function planHumanShuffle<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IShuffle<Instant>,
  clearance: number,
): IHumanShuffle {
  const { feet }: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  const yaw: number = context.entry.posture.yaw;
  const lead: AutoMovieHumanSide =
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(feet.right.ankle, feet.left.ankle),
      AutoMovieEngineVector3.fromHeading(yaw),
    ) > 0
      ? "right"
      : "left";
  const airborne: AutoMovieHumanSide | undefined = !feet.left.planted
    ? "left"
    : !feet.right.planted
      ? "right"
      : undefined;
  const free: AutoMovieHumanSide | undefined =
    props.free !== true || props.pivot === undefined
      ? undefined
      : props.pivot === "left"
        ? "right"
        : "left";
  const choices: Pick<
    IHumanShuffle,
    | "entry"
    | "yaw"
    | "count"
    | "travel"
    | "turn"
    | "swap"
    | "pivot"
    | "free"
    | "airborne"
  > = {
    entry: feet,
    yaw,
    count: props.count ?? 1,
    travel: AutoMovieEngineVector3.horizontal(props.travel),
    turn: props.turn ?? 0,
    swap: props.lead !== undefined && props.lead !== lead,
    ...(props.pivot === undefined ? {} : { pivot: props.pivot }),
    ...(free === undefined ? {} : { free }),
    ...(airborne === undefined ? {} : { airborne }),
  };
  admitHumanShuffle(props, choices);
  const lift: number = props.phases.time(props.start);
  const land: number = props.phases.time(props.end);
  const trail: IHumanShuffleSpan | undefined =
    props.follow === undefined
      ? undefined
      : {
          start: props.phases.time(props.follow.start),
          end: props.phases.time(props.follow.end),
        };
  const clock: Pick<
    IHumanShuffle,
    "lift" | "land" | "trail" | "span" | "end"
  > = {
    lift,
    land,
    ...(trail === undefined ? {} : { trail }),
    span: Math.max(land, trail?.end ?? land) - lift,
    end: props.phases.end,
  };
  admitHumanShuffleClock(props, { ...clock, count: choices.count });
  return {
    ...choices,
    ...clock,
    bearing:
      airborne !== undefined &&
      feet[airborne === "left" ? "right" : "left"].planted,
    first: props.first ?? chooseHumanShuffleFirst(choices, lead),
    drag: props.follow?.type === "drag",
    clearance,
  };
}
