import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBallistic } from "../../human-reaction/fall/prepare-human-fall/prepareBallistic";
import { admitFlightTurns } from "./turns/admitFlightTurns";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import type { IFlightPlan } from "./IFlightPlan";
import type { IFlightRelease } from "./IFlightRelease";

/**
 * Plan a flight without turns from its release: the landing part keeps its
 * offset from the root, so it flies the root's parabola (OpenStax University
 * Physics, volume 1, section 4.3) and lands at the later crossing of its plane.
 *
 * The landing part is the flying point, or the lowest sole of the release. The
 * plane is `land`'s, or the release's own level. With a `frame` placement the
 * landing part must also arrive over `land`'s origin, within the site
 * tolerance.
 *
 * @param path The flight's axis in the authoring tree, for refusals.
 */
export function planFlight(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IAirborne<string>,
  release: IFlightRelease,
  path: string,
): IAutoMovieResult<IFlightPlan, IAutoMovieMotionError, null> {
  for (const [axis, given] of [
    ["arrival", props.arrival],
    ["lift", props.lift],
  ] as const)
    if (given !== undefined)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `${path}.${axis}`,
        value: undefined,
        reason: `the compiler has no flight service yet for a declared ${axis}`,
        fix: `fly without ${axis}`,
      }, context.offset);
  if (props.turns !== undefined) {
    const turns: ReturnType<typeof admitFlightTurns> = admitFlightTurns(
      props.turns,
      `${path}.turns`,
      context.offset,
    );
    if (!turns.success) return turns;
  }
  const landing: NonNullable<typeof props.landing> =
    props.landing ?? (props.turns === undefined ? "point" : "feet");
  if (landing === "hands" || landing === "body")
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.landing`,
      value: landing,
      feasible: { kind: "alternatives", values: ["point", "feet"] },
      reason: `the compiler has no flight service yet that lands on the ${landing}`,
      fix: "land on the flying point or the feet",
    }, context.offset);
  const gravity: number = props.gravity ?? AutoMovieCoreGravity.STANDARD;
  const admitted = admitHumanNumericRange(`${path}.gravity`, gravity, {
    kind: "range", minimum: 0, maximum: null, unit: "m/s²",
  });
  if (!admitted.success) return admitted;
  const point: IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> =
    landing === "feet"
      ? {
          // The soles land under the root, as a course from the support plans.
          success: true,
          value: { x: 0, y: release.position.y - release.lowest.y, z: 0 },
        }
      : props.point === undefined
        ? { success: true, value: { x: 0, y: 0, z: 0 } }
        : offsetOf(props.point);
  if (!point.success) return point;
  const offset: IAutoMovieVector3 = point.value;
  const target: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> | undefined =
    props.land === undefined
      ? undefined
      : prepareReferenceFrameAt(context, { target: props.land })(0);
  if (target?.success === false) return withContactWarnings(target, point);
  const from: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(release.position, offset);
  // Without a stated land, the landing part returns to its own take-off level:
  // the flying point's level, or the soles' level for a foot landing.
  const plane: number = target?.value.position.y ?? from.y;
  const drop: number = from.y - plane;
  const seconds: number = prepareBallistic(
    { position: from, velocity: release.velocity },
    drop,
    gravity,
  ).end;
  if (!(seconds > 0 && Number.isFinite(seconds)))
    return withContactWarnings(refuseHumanMotion({
      kind: "reach",
      axis: `${path}.land`,
      value: plane,
      reason: `the ${landing === "feet" ? "soles" : "flying point"} never come down to the landing at ${plane.toFixed(3)} m from ${from.y.toFixed(3)} m at ${release.velocity.y.toFixed(3)} m/s upward`,
      fix: "launch the body toward the landing, or land it lower",
    }, context.offset, from), point, target);
  if (target !== undefined && (props.landingPlacement ?? "frame") === "frame") {
    const arrived: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      from,
      release.velocity,
      seconds,
    );
    const miss: number = Math.hypot(
      arrived.x - target.value.position.x,
      arrived.z - target.value.position.z,
    );
    if (miss > AutoMovieCoreFilmTolerance.SITE)
      return withContactWarnings(refuseHumanMotion({
        kind: "reach",
        axis: `${path}.land`,
        value: miss,
        feasible: {
          kind: "range", minimum: 0, maximum: AutoMovieCoreFilmTolerance.SITE, unit: "m",
        },
        reason: `the flight comes down ${(1000 * miss).toFixed(1)} mm from the landing's origin`,
        fix: "launch the body onto the landing, or land it at the landing's height only",
      }, context.offset, { ...arrived, y: target.value.position.y }), point, target);
  }
  const apex: number = gravity === 0 ? Infinity : release.velocity.y / gravity;
  return withContactWarnings({
    success: true,
    value: {
      release,
      gravity,
      seconds,
      offset,
      plane,
      ...(apex > 0 && apex < seconds ? { apex } : {}),
    },
  }, point, target);

  function offsetOf(
    target: NonNullable<typeof props.point>,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    const read = prepareReferenceFrameAt(context, { target })(0);
    return read.success
      ? {
          ...read,
          value: AutoMovieCoreVector3.subtract(context.entry.posture.root, read.value.position),
        }
      : read;
  }
}
