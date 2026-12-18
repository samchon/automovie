import { AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanEntrySupport } from "../../action-entry/readHumanEntrySupport";
import { fixedFlightSurface } from "../../flight/fixedFlightSurface";
import { positive } from "../../flight/positive";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";

/**
 * The take-off velocity of a ballistic flight from one point to another,
 * given its apex or its time (`AutoMovieMotionHumanFlight.solve`).
 *
 * With the apex `h` above the take-off and the rise `r` to the arrival,
 * `vy = √(2 g h)` and the time is `(vy + √(2 g (h - r))) / g`; with the time
 * `T`, `vy = (r + g T² / 2) / T`. The level components cover the level
 * distance in `T` (OpenStax University Physics, volume 1, section 4.3,
 * equations 4.19 to 4.22).
 */
export function prepareFlightSolve(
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
  const destination: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> =
    prepareReferenceFrameAt(context, { target: props.end })(0);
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
      const frame: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> =
        prepareReferenceFrameAt(context, { target: props.start })(0);
      return frame.success ? { ...frame, value: frame.value.position } : frame;
    }
    const left: IAutoMovieMotionHumanEntryState.ISupport | null =
      readHumanEntrySupport(context, "leftFoot");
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
