import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { positive } from "./positive";

/**
 * The take-off velocity of a ballistic flight from one point to another,
 * given its apex or its time.
 */
export function flightSolve(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ISolve,
): IAutoMovieMotionHumanFlight.ISolved {
  const apex: number | undefined = typeof props.apex === "object"
    ? props.apex.share * (context.body.measure.thigh + context.body.measure.shank)
    : props.apex;
  if ((apex === undefined) === (props.duration === undefined))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "apex",
      value: apex ?? null,
      reason:
        "a flight between two points is fixed by its apex or by its time, and exactly one must be given",
      fix: "give either apex or duration",
    });
  const from: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: props.start },
  )(0).position;
  const to: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: props.end,
  })(0).position;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const rise: number = to.y - from.y;
  let vy: number;
  let duration: number;
  if (apex !== undefined) {
    positive("apex", apex, "m");
    if (apex < rise)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "apex",
        value: apex,
        feasible: {
          kind: "range",
          minimum: rise,
          maximum: null,
          unit: "m",
        },
        reason: `the arrival lies ${rise.toFixed(3)} m above the take-off, higher than the ${apex.toFixed(3)} m apex`,
        fix: "jump higher, or aim lower",
      });
    vy = Math.sqrt(2 * g * apex);
    duration = (vy + Math.sqrt(2 * g * (apex - rise))) / g;
  } else {
    duration = props.duration!;
    positive("seconds", duration, "s");
    vy = (rise + (g * duration * duration) / 2) / duration;
  }
  return {
    velocity: {
      x: (to.x - from.x) / duration,
      y: vy,
      z: (to.z - from.z) / duration,
    },
    duration,
  };
}
