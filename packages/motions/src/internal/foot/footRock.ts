import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFoot, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanLimits } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";

import { turned } from "./turned";
import { prepareRocked } from "./prepareRocked";

/**
 * Raises a planted foot's heel over its ball, or its toes over its heel, by
 * an angle and sets it flat again over a window, the other end staying where
 * it was on the floor.
 */
export function footRock<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFoot.IRock<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const joints: IAutoMovieMotionHumanLimits["joints"] =
    AutoMovieMotionHumanLimits.of(context).joints;
  const ankle: IAutoMovieMotionHumanLimits.IRange | undefined = (
    props.side === "left" ? joints.leftFoot : joints.rightFoot
  )?.flexion;
  // A heel raised over the ball plantar-flexes the ankle (negative
  // flexion); toes raised over the heel dorsiflex it (positive).
  const room: number =
    ankle === undefined
      ? Infinity
      : props.point === "ball"
        ? -ankle.minimum
        : ankle.maximum;
  if (!(props.angle >= 0 && props.angle <= room))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "angle",
      value: props.angle,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: Number.isFinite(room) ? room : null,
        unit: "degrees",
      },
      reason: `a ${props.angle} degree rock about the ${props.point} is beyond the ankle's ${room.toFixed(0)} degree ${props.point === "ball" ? "plantar flexion" : "dorsiflexion"}`,
      fix: "ask for a smaller angle",
    });
  // Toes up is positive pitch: the heel raised over the ball pitches the
  // toes down, the toes raised over the heel pitch them up.
  const sign: number = props.point === "ball" ? -1 : 1;
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const peak: number =
    props.peak === undefined
      ? (start + end) / 2
      : props.phases.time(props.peak);
  const fall: number =
    props.holdEnd === undefined ? peak : props.phases.time(props.holdEnd);
  if (!(start <= peak && peak <= fall && fall <= end && start < end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: props.holdEnd === undefined ? "peak" : "until",
      value: props.holdEnd ?? props.peak ?? null,
      reason: `the rock's instants must run from, peak, until, to in order over a window that runs forward`,
      fix: "name a peak and an until inside the window, in order",
    });
  return turned(context, props, {
    command: "AutoMovieMotionHumanFoot.rock",
    axis: "pitch",
    stops: [start, peak, fall, end],
    turn: prepareRocked(sign, props.angle, { start, peak, fall, end }),
  });
}
