import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreGravity,
  AutoMovieCorePhysicalRotationVector,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { FlightIncomingPoint } from "../../airborne-motion/FlightIncomingPoint";
import { prepareHumanFlightIncoming } from "../../airborne-motion/prepareHumanFlightIncoming";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { refuseFlightLanding } from "../../jump/refuseFlightLanding";
import { prepareFindPreparedSegment } from "../../prepared-track-sampling/prepareFindPreparedSegment";
import { prepareReadPreparedRotation } from "../../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";

/** Seconds to each side of an entry whose rates its state already gives. */
const STEP: number = 1e-4;

/** The body as its flight brings it to the ground. */
export interface IFlightLandTouchdown {
  /** The displayed posture. */
  readonly posture: IAutoMovieMotionHumanPosture;

  /** The root's incoming velocity, metres per second. */
  readonly velocity: IAutoMovieVector3;

  /** The incoming rate of anything a posture gives, its unit per second. */
  readonly motion: (point: FlightIncomingPoint) => IAutoMovieVector3;
}

/**
 * Read the incoming side of a touchdown.
 *
 * The root's velocity is the tangent of its arc at the last key. Every other
 * rate is the difference of the displayed incoming postures, or comes from the
 * velocities of an entry that is airborne already.
 *
 * @param context The performer, with the flight prepared beneath the landing.
 * @param time The second of the touchdown on the performer's clock.
 * @param approach Whether any displayed approach may come down, as onto one
 *   foot, or only a keyed flight.
 * @returns The touchdown, or a finding when nothing such arrives there.
 */
export function prepareFlightLandTouchdown(
  context: IAutoMovieMotionHumanActionContext,
  time: number,
  approach: "any" | "flight",
): IAutoMovieResult<IFlightLandTouchdown, IAutoMovieMotionError, null> {
  const filmTime: number = context.offset + time;
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  for (let i: number = parts.length - 1; i >= 0; --i) {
    const part: IAutoMovieMotionHumanPreparedPart = parts[i]!;
    for (let k: number = part.tracks.length - 1; k >= 0; --k) {
      const track: IAutoMovieMotionHumanPreparedTrack = part.tracks[k]!;
      if (track.start >= time || track.end < time) continue;
      if (track.type === "posture" && track.channels.includes("root")) {
        // A flight's own posture flies its root on the projectile it read
        // (`prepareFlight`), so its displayed approach is the arc.
        if (approach === "any" || part.ends?.kind === "airborne") return displayed();
        return refuseFlightLanding(
          "time",
          time,
          "the incoming posture has no keyed root tangent",
          filmTime,
        );
      }
      if (track.type !== "root") continue;
      const { position, rotation } = track;
      const { coefficients, times, degree }: typeof position = position;
      const arc: boolean =
        part.ends === undefined &&
        times.length === 2 &&
        degree === 3 &&
        coefficients[2] === 0 &&
        coefficients[3] === 0 &&
        coefficients[6] === -AutoMovieCoreGravity.STANDARD / 2 &&
        coefficients[7] === 0 &&
        coefficients[10] === 0 &&
        coefficients[11] === 0;
      if (part.ends?.kind !== "airborne" && !arc) {
        if (approach === "any") return displayed();
        return refuseFlightLanding(
          "base",
          part.ends?.kind,
          "the incoming root track must belong to an airborne part",
          filmTime,
        );
      }
      const incoming: ReturnType<typeof prepareHumanFlightIncoming> =
        prepareHumanFlightIncoming(context, time);
      if (!incoming.success) return incoming;
      const { posture, motion }: typeof incoming.value = incoming.value;
      if (motion === undefined) continue;
      const segment: number = prepareFindPreparedSegment(position)(time);
      // At an interior key, the preceding polynomial supplies the incoming rate.
      const before: number =
        times[segment] === time && segment > 0 ? segment - 1 : segment;
      const elapsed: number = Math.max(
        0,
        Math.min(time, times[times.length - 1]!) - times[before]!,
      );
      const rate = (axis: number): number => {
        const first: number = (before * 3 + axis) * (degree + 1);
        let value: number = 0;
        for (let power: number = degree; power > 0; --power)
          value = value * elapsed + power * coefficients[first + power]!;
        return value;
      };
      return withContactWarnings(
        {
          success: true,
          value: {
            posture: {
              ...posture,
              ...humanPostureHeadingAngles(
                prepareReadPreparedRotation(rotation)(time),
              ),
              root: prepareReadPreparedVector(position)(time),
            },
            velocity: { x: rate(0), y: rate(1), z: rate(2) },
            motion,
          },
        },
        incoming,
      );
    }
  }
  if (
    context.entry.base.kind === "airborne" &&
    time === context.entry.time - context.offset
  ) {
    const incoming: ReturnType<typeof prepareHumanFlightIncoming> =
      prepareHumanFlightIncoming(context, time);
    if (!incoming.success) return incoming;
    const { posture }: typeof incoming.value = incoming.value;
    return withContactWarnings(
      {
        success: true,
        value: {
          posture,
          velocity: context.entry.velocity.linear,
          motion: carried(posture),
        },
      },
      incoming,
    );
  }
  return refuseFlightLanding(
    "base",
    context.entry.base.kind,
    "touchdown needs an airborne entry or an incoming keyed flight",
    filmTime,
  );

  /** Take every rate, the root's included, from the displayed approach. */
  function displayed(): ReturnType<typeof prepareFlightLandTouchdown> {
    const incoming: ReturnType<typeof prepareHumanFlightIncoming> =
      prepareHumanFlightIncoming(context, time);
    if (!incoming.success) return incoming;
    const { posture, motion }: typeof incoming.value = incoming.value;
    if (motion === undefined)
      return withContactWarnings(
        refuseFlightLanding(
          "time",
          time,
          "touchdown needs a descending displayed approach",
          filmTime,
          posture.root,
        ),
        incoming,
      );
    return withContactWarnings(
      {
        success: true,
        value: {
          posture,
          velocity: motion(({ root }): IAutoMovieVector3 => root),
          motion,
        },
      },
      incoming,
    );
  }

  /** Difference two postures the entry's velocities carry past the touchdown. */
  function carried(
    posture: IAutoMovieMotionHumanPosture,
  ): IFlightLandTouchdown["motion"] {
    const { linear, angular, joints }: typeof context.entry.velocity =
      context.entry.velocity;
    const moved = (t: number): IAutoMovieMotionHumanPosture => {
      const turned: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
      for (const bone of Object.keys(AutoMovieCoreBoneIndex) as AutoMovieHumanoidBone[]) {
        const spin: readonly [number, number, number] | undefined =
          joints[AutoMovieCoreBoneIndex[bone]];
        if (spin?.some((rate): boolean => rate !== 0) !== true) continue;
        const [flexion, abduction, twist]: readonly [number, number, number] =
          posture.joints[bone] ?? [0, 0, 0];
        turned[bone] = [
          flexion + spin[0] * t,
          abduction + spin[1] * t,
          twist + spin[2] * t,
        ];
      }
      const turn: IAutoMovieQuaternion = AutoMovieCorePhysicalRotationVector.exp(
        AutoMovieCoreVector3.scale(angular, t),
      );
      const root: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        posture.root,
        linear,
        t,
      );
      const ride = (point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieCoreVector3.add(
          root,
          AutoMovieCoreQuaternion.rotateVector(
            turn,
            AutoMovieCoreVector3.subtract(point, posture.root),
          ),
        );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      for (const limb of Object.keys(limbs) as AutoMovieHumanLimb[]) {
        const goal: IAutoMovieHumanLimbGoal = limbs[limb]!;
        if (goal.on === undefined)
          limbs[limb] = {
            ...goal,
            point: ride(goal.point),
            ...(goal.bend === undefined ? {} : { bend: ride(goal.bend) }),
            ...(goal.rotation === undefined
              ? {}
              : {
                  rotation: AutoMovieCoreQuaternion.multiply(turn, goal.rotation),
                }),
          };
      }
      return {
        ...posture,
        ...humanPostureHeadingAngles(
          AutoMovieCoreQuaternion.multiply(turn, humanPostureHeading(posture)),
        ),
        root,
        joints: turned,
        limbs,
      };
    };
    const before: IAutoMovieMotionHumanPosture = moved(-STEP);
    const after: IAutoMovieMotionHumanPosture = moved(STEP);
    return (point: FlightIncomingPoint): IAutoMovieVector3 =>
      AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.subtract(point(after), point(before)),
        1 / (2 * STEP),
      );
  }
}
