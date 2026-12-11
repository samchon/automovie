import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { positive } from "./positive";

/**
 * The take-off velocity of a ballistic flight from one point to another,
 * given its apex or its time.
 */
export function flightSolve(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ISolve,
): IAutoMovieResult<IAutoMovieMotionHumanFlight.ISolved, IAutoMovieMotionError, null> {
  const apex: number | undefined = typeof props.apex === "object"
    ? props.apex.share * (context.body.measure.thigh + context.body.measure.shank)
    : props.apex;
  if ((apex === undefined) === (props.duration === undefined))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "apex",
      value: apex ?? null,
      reason:
        "a flight between two points is fixed by its apex or by its time, and exactly one must be given",
      fix: "give either apex or duration",
    });
  const origin: IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> =
    readHumanValidation(context, (): IAutoMovieVector3 =>
      AutoMovieMotionHumanFrame.prepareAt(context, { target: props.start })(0).position,
    );
  if (!origin.success) return origin;
  const destination: IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> =
    readHumanValidation(context, (): IAutoMovieVector3 =>
      AutoMovieMotionHumanFrame.prepareAt(context, { target: props.end })(0).position,
    );
  if (!destination.success) return destination;
  const from: IAutoMovieVector3 = origin.value;
  const to: IAutoMovieVector3 = destination.value;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const rise: number = to.y - from.y;
  let vy: number;
  let duration: number;
  if (apex !== undefined) {
    const height = positive("apex", apex, "m");
    if (!height.success) return height;
    if (apex < rise)
      return refuseHumanMotion({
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
      }, context.offset, to);
    vy = Math.sqrt(2 * g * apex);
    duration = (vy + Math.sqrt(2 * g * (apex - rise))) / g;
  } else {
    duration = props.duration!;
    const clock = positive("seconds", duration, "s");
    if (!clock.success) return clock;
    vy = (rise + (g * duration * duration) / 2) / duration;
  }
  const value: IAutoMovieMotionHumanFlight.ISolved = {
    velocity: {
      x: (to.x - from.x) / duration,
      y: vy,
      z: (to.z - from.z) / duration,
    },
    duration,
  };
  return { success: true, value };
}
