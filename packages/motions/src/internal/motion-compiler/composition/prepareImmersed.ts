import {
  AutoMovieCoreMotionAirborneRotation,
  AutoMovieCoreMotionBallistic,
  AutoMovieCoreMotionHydrodynamics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWater,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitHumanEntryFreeHand } from "../../action-entry/admitHumanEntryFreeHand";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { prepareFloat as humanWaterPrepareFloat } from "../../aquatic-motion/human-water/prepareFloat";
import { prepareStroke as humanWaterPrepareStroke } from "../../aquatic-motion/human-water/prepareStroke";
import { prepareSum as humanWaterPrepareSum } from "../../aquatic-motion/human-water/prepareSum";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { prepareScalarProgress } from "../../phase-clock/prepareScalarProgress";
import { prepareHumanBeneath } from "../../reference-frames/prepareHumanBeneath";
import { plan as swimStrokePlan } from "../../surface-swim/swim-stroke/plan";

/**
 * Let water carry a body over the declared instants: float, coast from a
 * head-first speed, make one immersed breaststroke from rest, or brake an
 * entering body to a stop below the surface.
 *
 * Buoyancy trims the shape from still-water loads (`prepareFloat`); a coast
 * follows the heading drag (`prepareSum`, `prepareDragCoast`), and a stroke
 * integrates the prescribed shape's drag over the authored seconds
 * (`prepareStroke`). An entering body brakes uniformly from the velocity of the
 * motion beneath it to rest at the end (OpenStax University Physics Volume 1,
 * §3.4, equations 3.12 and 3.13), keeping the posture beneath at the entry.
 * The part ends on the immersed base with both hands free and no rigid contact.
 *
 * @param context The performer and its displayed entry.
 * @param phases The clock naming the water's entry and end instants.
 * @param props The water, speed, stroke or stop and instants.
 * @returns The prepared immersed part, or a finding for an invalid speed,
 *   water density, duration or occupied hand.
 */
export function prepareImmersed<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: { time(instant: Instant | "start" | "end"): number; end: number },
  props: IAutoMovieMotionHumanWater.IImmersed<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  for (const side of ["left", "right"] as const) {
    const hand: ReturnType<typeof admitHumanEntryFreeHand> =
      admitHumanEntryFreeHand(context, { side, axis: `${side}Hand` });
    if (!hand.success) return hand;
  }
  const { body, entry } = context;
  const { stroke, water } = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  const duration: number = end - start;
  const density: number = water.density ??
    AutoMovieCoreMotionHydrodynamics.WATER;
  const durationRange: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange(
      "duration",
      duration,
      {
        kind: "range",
        minimum: 0,
        maximum: Number.MAX_VALUE,
        open: "minimum",
        unit: "s",
      },
    );
  if (!durationRange.success) return durationRange;
  const speedRange: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange(
      "speed",
      props.speed ?? 0,
      {
        kind: "range",
        minimum: 0,
        maximum: stroke === undefined ? Number.MAX_VALUE : 0,
        unit: "m/s",
      },
    );
  if (!speedRange.success) return speedRange;
  const densityRange: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange(
      "water.density",
      density,
      {
        kind: "range",
        minimum: 0,
        maximum: Number.MAX_VALUE,
        open: "minimum",
        unit: "kg/m³",
      },
    );
  if (!densityRange.success) return densityRange;

  const beneath: ReturnType<typeof prepareHumanBeneath> = prepareHumanBeneath(
    context,
  );
  const hasBeneath: boolean = (context.beneath?.length ?? 0) > 0;
  function velocityAtStart(): IAutoMovieVector3 {
    if (!hasBeneath || start <= 0) return { ...entry.velocity.linear };
    const current: IAutoMovieMotionHumanPosture = beneath(start);
    const before: IAutoMovieMotionHumanPosture = beneath(
      start - AutoMovieCoreMotionAirborneRotation.DELTA,
    );
    return AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.subtract(current.root, before.root),
      1 / AutoMovieCoreMotionAirborneRotation.DELTA,
    );
  }

  if (props.stop === true) {
    // Uniform braking from the entering velocity to rest over the interval:
    // x(t) = x0 + v0 t (1 - t / (2T)), so the body stops at x0 + v0 T / 2.
    const posture: IAutoMovieMotionHumanPosture = beneath(start);
    let velocity: IAutoMovieVector3 = velocityAtStart();
    if (props.speed !== undefined) {
      const length: number = AutoMovieCoreVector3.length(velocity);
      if (length > 0 && Number.isFinite(length))
        velocity = AutoMovieCoreVector3.scale(velocity, props.speed / length);
      else {
        const forward: IAutoMovieVector3 = humanFrameForward(posture.yaw);
        const heading: IAutoMovieVector3 = posture.pitch < 0
          ? AutoMovieCoreVector3.scale(forward, -1)
          : forward;
        velocity = AutoMovieCoreVector3.scale(heading, props.speed);
      }
    }
    const halfRate: number = 0.5 / duration;
    const stopped: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: AutoMovieCoreVector3.addScaled(
        posture.root,
        velocity,
        duration / 2,
      ),
    };
    const read: (t: number) => IAutoMovieMotionHumanPosture = (
      t: number,
    ): IAutoMovieMotionHumanPosture => {
      if (t < start) return beneath(t);
      const elapsed: number = Math.min(t - start, duration);
      if (elapsed >= duration) return stopped;
      return {
        ...posture,
        root: AutoMovieCoreVector3.addScaled(
          posture.root,
          velocity,
          elapsed * (1 - elapsed * halfRate),
        ),
      };
    };
    return {
      success: true,
      value: prepareHumanPlan({
        end: phases.end,
        events: [],
        contacts: [],
        hands: ["left", "right"],
        base: { kind: "immersed" },
        posture: read,
      }),
    };
  }

  const planned: ReturnType<typeof swimStrokePlan> = swimStrokePlan({
    body,
    entry: entry.posture,
    stroke: stroke ?? "float",
    water: water.surface,
    cycles: 1,
    stationary: true,
    tempo: 1,
  });
  if (!planned.success) return planned;
  const keys: IAutoMovieMotionHumanActionPlan = planned.value;
  const shape: IAutoMovieMotionHumanPosture = keys.posture(0);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bones: IAutoMovieResolvedBones = bonesOf(resolve(shape).pose);
  const float: ReturnType<ReturnType<typeof humanWaterPrepareFloat>> =
    humanWaterPrepareFloat(body, { ...water, density })(bones);
  if (!float.success)
    return {
      ...float,
      errors: float.errors.map(
        (error: IAutoMovieMotionError): IAutoMovieMotionError => ({
          ...error,
          performer: context.subject,
          location: {
            ...error.location,
            subject: context.subject,
            filmTime: entry.time,
            point: shape.root,
          },
        }),
      ),
    };
  const lift: number = float.value;
  const inWindow = (
    at: (local: number) => IAutoMovieMotionHumanPosture,
  ): ((t: number) => IAutoMovieMotionHumanPosture) =>
    (t: number): IAutoMovieMotionHumanPosture =>
      t < start
        ? beneath(t)
        : at(Math.min(t - start, duration));

  if (stroke === undefined) {
    const afloat: IAutoMovieMotionHumanPosture = {
      ...shape,
      root: { ...shape.root, y: shape.root.y + lift },
    };
    const direction: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      humanFrameForward(shape.yaw),
      -1,
    );
    const speed: number = props.speed ??
      Math.max(
        0,
        AutoMovieCoreVector3.dot(velocityAtStart(), direction),
      );
    return {
      success: true,
      value: prepareHumanPlan({
        end: phases.end,
        events: [{ name: "afloat", time: start }],
        contacts: [],
        hands: ["left", "right"],
        base: { kind: "immersed" },
        posture: inWindow(
          speed === 0 ? () => afloat : prepareCoast(afloat, lift, speed),
        ),
      }),
    };
  }

  const direction: IAutoMovieVector3 = humanFrameForward(shape.yaw);
  const progress: (t: number) => number = prepareScalarProgress({
    from: 0,
    to: duration,
    shape: "linear",
  });
  const keyEnd: number = keys.end;
  const keyScale: number = keyEnd === 0 ? 0 : duration / keyEnd;
  const keyAt: IAutoMovieMotionHumanActionPlan.Read = (
    t: number,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture =>
    keys.posture(progress(t) * keyEnd, projection);
  const integrated: ReturnType<ReturnType<typeof humanWaterPrepareStroke>> =
    humanWaterPrepareStroke(body, waterAt(lift))({
      duration,
      direction,
      bonesAt: (t: number): IAutoMovieResolvedBones =>
        t === 0 ? bones : bonesOf(resolve(keyAt(t)).pose),
    });
  if (!integrated.success) return integrated;
  const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    integrated.value;
  return {
    ...integrated,
    value: prepareHumanPlan({
      end: phases.end,
      events: keys.events.map(
        (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
          ...event,
          time: start +
            (event.time === keyEnd ? duration : event.time * keyScale),
        }),
      ),
      contacts: [],
      hands: ["left", "right"],
      base: { kind: "immersed" },
      posture: inWindow(
        (
          t: number,
          projection?: IAutoMovieMotionHumanPosture.Projection,
        ): IAutoMovieMotionHumanPosture => {
          const key: IAutoMovieMotionHumanPosture = keyAt(t, projection);
          return {
            ...key,
            root: AutoMovieCoreVector3.add(
              { ...key.root, y: key.root.y + lift },
              AutoMovieCoreVector3.scale(
                direction,
                trajectory.at(t).x[0]!,
              ),
            ),
          };
        },
      ),
    }),
  };

  /** Keep drag depths in the unlifted shape's frame. */
  function waterAt(height: number): IAutoMovieMotionHumanWater {
    return { ...water, surface: water.surface - height, density };
  }

  /** Prepare drag along the held shape's head-first heading. */
  function prepareCoast(
    afloat: IAutoMovieMotionHumanPosture,
    height: number,
    speed: number,
  ): (t: number) => IAutoMovieMotionHumanPosture {
    const direction: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      humanFrameForward(afloat.yaw),
      -1,
    );
    const drag: IAutoMovieVector3 = humanWaterPrepareSum(
      body,
      waterAt(height),
    )(bones, direction).drag;
    const factor: number = -AutoMovieCoreVector3.dot(drag, direction) /
      body.profile.mass;
    const coast: (t: number) => AutoMovieCoreMotionBallistic.ICoast =
      AutoMovieCoreMotionBallistic.prepareDragCoast(speed, factor);
    return (t: number): IAutoMovieMotionHumanPosture => ({
      ...afloat,
      root: AutoMovieCoreVector3.add(
        afloat.root,
        AutoMovieCoreVector3.scale(direction, coast(t).distance),
      ),
    });
  }
}
