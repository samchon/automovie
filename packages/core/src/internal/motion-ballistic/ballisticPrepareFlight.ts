import type {
  IAutoMovieProjectile,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";
import { copyFlightBoundary } from "./copyFlightBoundary";
import { prepareFlightAttitude } from "./prepareFlightAttitude";
import { prepareFree } from "./prepareFree";

/**
 * Prepare one bounded point or sphere leg under constant gravity.
 */
export function ballisticPrepareFlight(
  input: AutoMovieCoreMotionBallistic.IFlightLegInput,
):
  | IAutoMovieResult.ISuccess<AutoMovieCoreMotionBallistic.IFlightLeg, never>
  | IKernelRefusal<AutoMovieCoreMotionBallistic.FlightLegRefusal> {
  const { projectile, radius, scope }: AutoMovieCoreMotionBallistic.IFlightLegInput = input;
  const time: number = input.time ?? scope.start;
  const scale: number = input.placement?.scale ?? 1;
  const offset: number = input.placement?.offset ?? 0;
  const requested: number = input.end ?? Infinity;
  // A flight scope needs both ends.
  if (
    scope.start === -Infinity ||
    scope.end === Infinity ||
    scope.start > scope.end
  )
    return refuseKernel(
      "span",
      "scope.end",
      scope.end,
      "Supply a finite, ordered scope.",
    );
  if (time < scope.start || time > scope.end)
    return refuseKernel(
      "span",
      "time",
      time,
      "Place the release within the consumer scope.",
    );
  if (scale <= 0 || requested < 0)
    return scale > 0
      ? refuseKernel(
          "span",
          "end",
          requested,
          "Supply a nonnegative leg end.",
        )
      : refuseKernel(
          "span",
          "placement.scale",
          scale,
          "Use a positive action scale.",
        );
  if (radius < 0)
    return refuseKernel(
      "extent",
      "radius",
      radius,
      "Supply a nonnegative radius.",
    );
  if (
    projectile.drag !== undefined &&
    projectile.drag.coefficient !== 0 &&
    projectile.drag.area !== 0 &&
    projectile.drag.density !== 0
  )
    return refuseKernel(
      "drag",
      "drag.coefficient",
      projectile.drag.coefficient,
      "Use a zero drag factor for a constant-gravity leg.",
    );

  const release: number = offset + scale * time;
  const closing: number = offset + scale * scope.end;
  // The placed release and closing can overflow.
  if (release === -Infinity || closing === Infinity || closing < release)
    return refuseKernel(
      "resolution",
      "placement.offset",
      release,
      "Place the scope on a representable film interval.",
    );
  const available: number = closing - release;
  const end: number = Math.min(requested, available);
  if (
    // The elapsed time can overflow.
    end === Infinity ||
    (available === 0 && time < scope.end && requested > 0)
  )
    return refuseKernel(
      "resolution",
      "scope.end",
      closing,
      "Use film seconds that preserve the elapsed time through closing.",
    );

  const attitude: IAutoMovieProjectile.IAttitude | undefined =
    projectile.attitude;
  if (attitude?.kind === "velocity")
    return refuseKernel(
      "attitude",
      "attitude",
      0,
      "Use fixed or fixed-axis attitude.",
    );
  const rotation: IAutoMovieQuaternion | undefined =
    attitude === undefined
      ? undefined
      : AutoMovieCoreQuaternion.copy(
          attitude.rotation ?? AutoMovieCoreQuaternion.identity(),
        );
  const axis: IAutoMovieVector3 =
    attitude?.kind === "spin"
      ? AutoMovieCoreVector3.normalize(attitude.axis)
      : { x: 0, y: 0, z: 0 };
  const rate: number = attitude?.kind === "spin" ? attitude.rate : 0;
  if (rate !== 0 && AutoMovieCoreVector3.length(axis) === 0)
    return refuseKernel(
      "attitude",
      "attitude.axis",
      0,
      "Give a nonzero axis for a spinning leg.",
    );
  // The spun angle can overflow.
  if (rate !== 0 && Math.abs(rate) * end === Infinity)
    return refuseKernel(
      "resolution",
      "attitude.rate",
      rate,
      "Make the total rotation representable over the leg.",
    );

  const origin: IAutoMovieVector3 = Object.freeze({ ...projectile.origin });
  const velocity: IAutoMovieVector3 = Object.freeze({
    ...projectile.velocity,
  });
  const gravity: IAutoMovieVector3 = Object.freeze({ ...projectile.gravity });
  const moved: (t: number) => AutoMovieCoreMotionBallistic.IState = prepareFree(
    origin,
    velocity,
    gravity,
  );
  const spun: (t: number) => AutoMovieCoreMotionBallistic.IFlightLegState = prepareFlightAttitude(
    moved,
    rotation,
    axis,
    rate,
  );
  const initial: AutoMovieCoreMotionBallistic.IFlightLegState = {
    ...spun(0),
    position: origin,
    velocity,
  };
  const terminal: AutoMovieCoreMotionBallistic.IFlightLegState = end === 0
    ? initial
    : spun(end);
  if (
    // The terminal state can overflow.
    AutoMovieCoreVector3.length(terminal.velocity) === Infinity ||
    AutoMovieCoreVector3.length(terminal.position) === Infinity
  )
    return refuseKernel(
      "resolution",
      "end",
      end,
      "Use a scope whose closing state is representable.",
    );
  return {
    success: true,
    value: {
      interval: Object.freeze({ start: 0, end }),
      placement: Object.freeze({ offset: release, scale: 1 }),
      origin,
      velocity,
      gravity,
      radius,
      at: (t: number): AutoMovieCoreMotionBallistic.IFlightLegState => {
        if (t < 0) return copyFlightBoundary(initial, true);
        if (t === 0) return copyFlightBoundary(initial, false);
        if (t < end) return spun(t);
        return copyFlightBoundary(terminal, t > end);
      },
    },
  };
}
