import { AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../primitives/human/authoring/navigation/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { fixedFlightSurface } from "./fixedFlightSurface";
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
    departure();
  if (!origin.success) return origin;
  const destination: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.end })(0);
  if (!destination.success) return withContactWarnings(destination, origin);
  const from: IAutoMovieVector3 = origin.value;
  const to: IAutoMovieVector3 = destination.value.position;
  const g: number = AutoMovieCoreGravity.STANDARD;
  const rise: number = to.y - from.y;
  let vy: number;
  let duration: number;
  if (apex !== undefined) {
    const height: ReturnType<typeof positive> = positive("apex", apex, "m");
    if (!height.success)
      return withContactWarnings(height, origin, destination);
    if (apex < rise)
      return withContactWarnings(refuseHumanMotion({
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
      }, context.offset, to), origin, destination);
    vy = Math.sqrt(2 * g * apex);
    duration = (vy + Math.sqrt(2 * g * (apex - rise))) / g;
  } else {
    duration = props.duration!;
    const clock: ReturnType<typeof positive> = positive(
      "seconds",
      duration,
      "s",
    );
    if (!clock.success) return withContactWarnings(clock, origin, destination);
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
  return withContactWarnings({ success: true, value }, origin, destination);

  function departure(): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    if (props.start !== "support") {
      const frame: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> =
        AutoMovieMotionHumanFrame.prepareAt(context, { target: props.start })(
          0,
        );
      return frame.success ? { ...frame, value: frame.value.position } : frame;
    }
    const left: ReturnType<typeof AutoMovieMotionHumanEntry.support> =
      AutoMovieMotionHumanEntry.support(context, "leftFoot");
    if (
      left === null ||
      (left.support.kind !== "ground" &&
      left.support.kind !== "prop")
    )
      return refuseHumanMotion({
        kind: "base", axis: "support", value: left?.support.kind,
        reason: "the flight has no fixed departure surface",
        fix: "stand on the ground or a stationary fixture before taking off",
      }, context.offset);
    const plane: ReturnType<typeof fixedFlightSurface> =
      fixedFlightSurface(context, left.support);
    return plane.success
      ? { ...plane, value: { ...context.entry.posture.root, y: plane.value } }
      : plane;
  }
}
