import {
  AutoMovieCoreGravity,
  AutoMovieCoreMotionAirborneRotation,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../../action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { prepareHumanLowestSole } from "../../foot-support/prepareHumanLowestSole";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanShapeBlend } from "../../pose-shape-blend/prepareHumanShapeBlend";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import type { IFlightRelease } from "./IFlightRelease";
import { planFlight } from "./planFlight";
import { prepareFlightLaunch } from "./prepareFlightLaunch";
import { prepareFlightTurns } from "./turns/prepareFlightTurns";

/**
 * Fly from `start` to `end` without turning: the body leaves its support and
 * its landing part comes down on the landing at `end`.
 *
 * The root flies the parabola of its release (OpenStax University Physics,
 * volume 1, section 4.3) at the heading it leaves with. The release is the
 * push's (`measureFlightTakeoffRelease`) when given, else the posture beneath
 * at `start` with its velocity and the launch. Without a launch the flight
 * joins the postures beneath at `start` and `end`, the projectile between their
 * roots, so it meets a hang or a stance. A declared shape closes over the
 * first fifth, or by `closed`, and opens again from `open`, or the last fifth,
 * with a minimum-jerk weight. `end` must be the second the plan lands:
 * {@link measureFlight} times it. The part publishes `apex`, with `closed` and
 * `opened` for a shape.
 *
 * @param release The push's release when the flight follows one.
 * @param path The operation's axis in the authoring tree, for refusals.
 */
export function prepareFlight<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanFlight.IAirborne<Instant>,
  release: IFlightRelease | undefined,
  path: string,
): IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedPart | null
> {
  const window = readHumanValidation(context, () => ({
    start: phases.time(props.start),
    end: phases.time(props.end),
    closed: props.closed === undefined ? undefined : phases.time(props.closed),
    open: props.open === undefined ? undefined : phases.time(props.open),
  }));
  if (!window.success) return window;
  const { start, end } = window.value;
  if (!(end > start))
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.end`,
      value: end,
      feasible: { kind: "range", minimum: start, maximum: null, open: "minimum", unit: "s" },
      reason: `the flight ends at ${end} s, not after it leaves at ${start} s`,
      fix: "end the flight after it leaves",
    }, context.offset + start);
  const span: number = end - start;
  const closed: number = window.value.closed ?? start + span / 5;
  const open: number = window.value.open ?? end - span / 5;
  if (props.shape !== undefined && !(start < closed && closed <= open && open < end))
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.closed`,
      value: closed,
      reason: "the shape closes after the flight leaves and opens again before it lands",
      fix: "order start, closed, open and end",
    }, context.offset + closed);
  const beneath = prepareHumanBeneathObservation(context);
  const leaving: ReturnType<typeof beneath> = beneath(start);
  if (!leaving.success) return withContactWarnings(leaving, window);
  const posture: IAutoMovieMotionHumanPosture = leaving.value;
  const gravity: number = props.gravity ?? AutoMovieCoreGravity.STANDARD;

  // The release, and the plan that lands it.
  let from: IFlightRelease;
  let apex: number | undefined;
  if (props.launch === undefined) {
    const arriving: ReturnType<typeof beneath> = beneath(end);
    if (!arriving.success) return withContactWarnings(arriving, window, leaving);
    const to: IAutoMovieVector3 = arriving.value.root;
    from = {
      position: posture.root,
      velocity: {
        x: (to.x - posture.root.x) / span,
        y: (to.y - posture.root.y) / span + (gravity * span) / 2,
        z: (to.z - posture.root.z) / span,
      },
      lowest: lowestOf(posture),
    };
    const top: number = gravity === 0 ? Infinity : from.velocity.y / gravity;
    if (top > 0 && top < span) apex = top;
  } else {
    if (release !== undefined) from = release;
    else {
      // The velocity the motion beneath carries the root at as it lets go,
      // differenced over the rotation history's own half-interval.
      const before: ReturnType<typeof beneath> = beneath(
        start - AutoMovieCoreMotionAirborneRotation.DELTA,
      );
      const incoming: IAutoMovieVector3 = before.success && start > 0
        ? AutoMovieCoreVector3.scale(
            AutoMovieCoreVector3.subtract(posture.root, before.value.root),
            1 / AutoMovieCoreMotionAirborneRotation.DELTA,
          )
        : context.entry.velocity.linear;
      const launched: ReturnType<typeof prepareFlightLaunch> = prepareFlightLaunch(
        context,
        props.launch,
        0,
        incoming,
        start,
        `${path}.launch`,
      );
      if (!launched.success) return withContactWarnings(launched, window, leaving);
      from = { position: posture.root, velocity: launched.value, lowest: lowestOf(posture) };
    }
    const plan: ReturnType<typeof planFlight> = planFlight(context, props, from, path);
    if (!plan.success) return withContactWarnings(plan, window, leaving);
    const expected: number = start + plan.value.seconds;
    if (Math.abs(end - expected) > 16 * Number.EPSILON * Math.max(1, end, expected))
      return withContactWarnings(refuseHumanMotion({
        kind: "parameter",
        axis: props.land === undefined ? `${path}.end` : `${path}.land`,
        value: end,
        feasible: { kind: "range", minimum: expected, maximum: expected, unit: "s" },
        reason: props.land === undefined
          ? `the flight lands at ${expected} s, not at its end ${end} s`
          : `the flight meets its declared landing at ${expected} s, not at its end ${end} s`,
        fix: props.land === undefined
          ? "time the flight's phase with the flight itself"
          : "time the flight's phase with the flight itself, or move the landing to where it ends",
      }, context.offset + end), window, leaving, plan);
    apex = plan.value.apex;
  }

  const joints: (t: number) => IAutoMovieMotionHumanPosture["joints"] = shaped();
  const turns: ReturnType<typeof prepareFlightTurns> | undefined =
    props.turns === undefined
      ? undefined
      : prepareFlightTurns(
          context,
          props.turns,
          posture,
          joints,
          start,
          end,
          `${path}.turns`,
        );
  if (turns !== undefined && !turns.success)
    return withContactWarnings(turns, window, leaving);
  const turn = turns !== undefined && turns.success ? turns.value : undefined;
  const { x: px, y: py, z: pz } = from.position;
  const { x: vx, y: vy, z: vz } = from.velocity;
  const half: number = gravity / 2;
  const read = (t: number): IAutoMovieMotionHumanPosture => {
    const s: number = t - start;
    const oriented: IAutoMovieMotionHumanPosture = turn === undefined
      ? posture
      : { ...posture, ...humanPostureHeadingAngles(turn.orientation(t)) };
    return {
      ...oriented,
      root: { x: px + vx * s, y: py + vy * s - half * s * s, z: pz + vz * s },
      joints: joints(t),
      limbs: {},
    };
  };
  const events: IAutoMovieMotionEvent[] = [
    ...(props.shape === undefined ? [] : [{ name: "closed", time: closed }]),
    ...(apex === undefined ? [] : [{ name: "apex", time: start + apex }]),
    ...(props.shape === undefined ? [] : [{ name: "opened", time: open }]),
    ...(props.land === undefined ? [] : [{ name: "land", time: end }]),
  ].sort((a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number => a.time - b.time);
  return withContactWarnings({
    success: true,
    value: prepareHumanPart({
      tracks: [{
        type: "posture",
        name: `flight:${start}:${end}`,
        slot: 0,
        start,
        end,
        over: true,
        channels: HUMAN_CHANNEL_ORDER,
        driven: HUMAN_CHANNEL_ORDER,
        read,
      }],
      events,
      ...(props.land === undefined ? { ends: { kind: "airborne" as const } } : {}),
      flights: 1,
    }),
  }, window, leaving);

  function lowestOf(of: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return prepareHumanLowestSole(context.body)(
      preparePoseBones(context.body)(prepareResolveHumanPosture(context.body)(of).pose),
    );
  }

  function shaped(): (t: number) => IAutoMovieMotionHumanPosture["joints"] {
    if (props.shape === undefined) return () => posture.joints;
    const { trunk = {}, both = {}, left, right } = props.shape;
    const held: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
      ...prepareExerciseKeyFrom(context.body)(trunk, both, left, right).joints,
    };
    const blend = prepareHumanShapeBlend(posture.joints, held);
    const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
    return (t: number) =>
      t < closed
        ? blend(share((t - start) / (closed - start)))
        : t <= open
          ? blend(1)
          : blend(share((end - t) / (end - open)));
  }
}
