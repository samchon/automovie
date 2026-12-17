import {
  AutoMovieCoreMath,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { HUMAN_POSTURE_KNEE } from "../../body-kinematics/HUMAN_POSTURE_KNEE";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import type { IFlightLanding } from "../../jump/IFlightLanding";
import { admitFlightLegKeys } from "../../jump/admitFlightLegKeys";
import { prepareHumanPostureShort } from "../../jump/prepareHumanPostureShort";
import { refuseFlightLanding } from "../../jump/refuseFlightLanding";
import { prepareHumanLegGoal } from "../../limb-chain-placement/prepareHumanLegGoal";
import { prepareHumanLegReader } from "../../limb-swivel/prepareHumanLegReader";
import { prepareStandRoot } from "../../locomotion/prepareStandRoot";
import { prepareHumanShapeBlend } from "../../pose-shape-blend/prepareHumanShapeBlend";
import { prepareHipJoints } from "../../rider-placement/equestrian/prepareHipJoints";
import { FLIGHT_LAND_HEEL_DOWN } from "./FLIGHT_LAND_HEEL_DOWN";
import {
  type ILandingDescent,
  type ILandingDescentCourse,
  prepareLandingDescent,
} from "./prepareLandingDescent";

type Angles = readonly [number, number, number];

/**
 * Absorb a two-footed touchdown over planted feet and stand.
 *
 * The root, the trunk's attitude and the joints follow the landing body's
 * critically damped system ({@link prepareLandingDescent}). A foot that touched
 * with its ball turns about it until the heel is down, after the time players
 * take ({@link FLIGHT_LAND_HEEL_DOWN}) or when the sinking hip first lets the
 * leg reach the flat foot, whichever is later. The turn is the minimum-jerk
 * movement between two rests (Flash and Hogan 1985).
 *
 * @param context The performer.
 * @param landing The touchdown, its feet and the clock.
 * @param path The operand's address, for the findings.
 * @returns The landing, or a finding for a depth the touchdown has passed
 *   already or a foot the legs cannot reach.
 */
export function prepareFlightLandBothFeet(
  context: IAutoMovieMotionHumanActionContext,
  landing: IFlightLanding,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { start, end, clockEnd, posture, velocity, feet, depth }: IFlightLanding =
    landing;
  const { body }: IAutoMovieMotionHumanActionContext = context;
  if (depth !== undefined) {
    const admitted: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange(`${path}.props.depth`, depth, {
        kind: "range",
        minimum: 0,
        maximum: 130,
        unit: "deg",
      });
    if (!admitted.success) return admitted;
  }
  const fall: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "incoming descent",
    -velocity.y,
    { kind: "range", minimum: 0, maximum: null, unit: "m/s" },
  );
  if (!fall.success) return fall;

  const standing: IAutoMovieVector3 = prepareStandRoot(body)(
    { left: feet.left.ankle, right: feet.right.ankle },
    posture.yaw,
  );
  const hips: ReturnType<ReturnType<typeof prepareHipJoints>> = prepareHipJoints(body)(
    posture.root,
    humanPostureHeading(posture),
    posture.joints.hips,
  );
  const short: ReturnType<typeof prepareHumanPostureShort> =
    prepareHumanPostureShort(body);
  const travel: number = depth === undefined
    ? prepareLandingDescent.TRAVEL * body.measure.hipHeight
    : standing.y - posture.root.y + sink(short(depth));
  const descent: ILandingDescent = {
    root: posture.root,
    velocity,
    rest: standing,
    travel,
    seconds: end - start,
  };
  const prepared: ILandingDescentCourse | null = prepareLandingDescent(descent);
  if (prepared === null)
    return refuseFlightLanding(
      `${path}.props.depth`,
      depth ?? travel,
      "touchdown is already at the depth the landing may reach",
      context.offset + start,
      posture.root,
    );
  const course: ILandingDescentCourse = prepared;

  const rolling: readonly AutoMovieHumanSide[] = (["left", "right"] as const).filter(
    (side): boolean => feet[side].touch !== undefined,
  );
  const spans: ReturnType<typeof short> = short(HUMAN_POSTURE_KNEE);
  const until: number = course.bottom ?? end - start;
  const reached: number = rolling.length === 0 || !stretched(0)
    ? 0
    : stretched(until)
      ? end - start
      : AutoMovieCoreMath.bracketedBisection(
          stretched,
          0,
          until,
          Number.MIN_VALUE,
        );
  const roll: number = Math.min(
    end - start,
    Math.max(FLIGHT_LAND_HEEL_DOWN, reached),
  );
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const legs: Readonly<Record<AutoMovieHumanSide, ReturnType<typeof leg>>> = {
    left: leg("left"),
    right: leg("right"),
  };

  const heading: ReturnType<typeof AutoMovieCoreQuaternion.prepareSlerp> =
    AutoMovieCoreQuaternion.prepareSlerp(
      humanPostureHeading(posture),
      humanPostureHeading({ yaw: posture.yaw, pitch: 0, roll: 0 }),
    );
  const stance: IAutoMovieMotionHumanPosture["joints"] = {
    ...body.relaxed,
    ...body.upright.joints,
  };
  const joints: ReturnType<typeof prepareHumanShapeBlend> = prepareHumanShapeBlend(
    { ...stance, ...posture.joints },
    stance,
  );
  const toes: readonly (readonly ["leftToes" | "rightToes", Angles])[] = (
    ["leftToes", "rightToes"] as const
  ).flatMap((bone) => {
    const angles: Angles | undefined = posture.joints[bone];
    return angles?.some((angle): boolean => angle !== 0) === true
      ? [[bone, angles] as const]
      : [];
  });

  const turns: boolean = rolling.length !== 0 || toes.length !== 0;
  const admitted: ReturnType<typeof admitFlightLegKeys> = admitFlightLegKeys(
    context,
    read,
    [
      0,
      ...(turns ? [roll] : []),
      ...(course.bottom === undefined ? [] : [course.bottom]),
      end - start,
    ]
      .sort((a, b) => a - b)
      .map((t): number => start + t),
  );
  if (!admitted.success) return admitted;
  const name: string = `flightLanding:${start}:${end}`;
  const channels: IAutoMovieMotionHumanPreparedPosture["channels"] = [
    "root",
    "trunk",
    "head",
    ...(context.entry.holds.left !== undefined
      ? []
      : (["leftArm", "leftHand"] as const)),
    ...(context.entry.holds.right !== undefined
      ? []
      : (["rightArm", "rightHand"] as const)),
    "leftLeg",
    "rightLeg",
  ];
  return {
    success: true,
    value: prepareHumanPart({
      tracks: [
        {
          type: "posture",
          name,
          slot: 0,
          start,
          end,
          over: true,
          channels,
          driven: channels,
          read,
        },
        { type: "goals", of: name, slot: 0, start, end },
      ],
      events: [
        { name: "touchdown", time: start },
        { name: "stood", time: end },
      ],
      contacts: (["left", "right"] as const).map((side) => ({
        part: `${side}Foot`,
        kind: "plant",
        start: start / clockEnd,
        end: end / clockEnd,
        support: landing.on ?? { kind: "ground", height: feet[side].height },
      })),
      ends: { kind: "standing" },
    }),
  };

  /** How far the root must sink for both legs to take a knee flexion. */
  function sink(drop: ReturnType<typeof short>): number {
    return Math.max(
      drop(hips.left, feet.left.ankle),
      drop(hips.right, feet.right.ankle),
    );
  }

  /** Whether a heel that is still up would stretch its leg, flat. */
  function stretched(t: number): boolean {
    const moved: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      course.position(t),
      posture.root,
    );
    return rolling.some(
      (side): boolean =>
        spans(AutoMovieCoreVector3.add(hips[side], moved), feet[side].ankle) > 0,
    );
  }

  /** A leg's goal: its foot about the ball until flat, then planted. */
  function leg(
    side: AutoMovieHumanSide,
  ): (
    posed: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieHumanLimbGoal {
    const flat: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
      body,
      side,
      feet[side],
      true,
    );
    const touch: IFlightLanding["feet"]["left"]["touch"] = feet[side].touch;
    if (touch === undefined) return (posed) => flat(posed);
    const turn: ReturnType<typeof AutoMovieCoreQuaternion.prepareSlerp> =
      AutoMovieCoreQuaternion.prepareSlerp(touch.rotation, feet[side].rotation);
    const goal: ReturnType<typeof prepareHumanLegReader> = prepareHumanLegReader(
      body,
      side,
      feet[side].rotation,
      true,
    );
    return (posed, t) => {
      if (t >= roll) return flat(posed);
      const rotation: IAutoMovieQuaternion = turn(share(t / roll));
      return goal(
        posed,
        AutoMovieCoreVector3.subtract(
          touch.contact,
          AutoMovieCoreQuaternion.rotateVector(rotation, touch.ball),
        ),
        rotation,
        true,
      );
    };
  }

  function read(time: number): IAutoMovieMotionHumanPosture {
    const t: number = Math.max(0, time - start);
    const given: number = course.share(t);
    const kept: number = t < roll ? 1 - share(t / roll) : 0;
    const shown: IAutoMovieMotionHumanPosture["joints"] = { ...joints(given) };
    for (const [bone, angles] of toes)
      shown[bone] = [angles[0] * kept, angles[1] * kept, angles[2] * kept];
    const posed: IAutoMovieMotionHumanPosture = {
      ...posture,
      ...humanPostureHeadingAngles(heading(given)),
      joints: shown,
      root: course.position(t),
    };
    return {
      ...posed,
      limbs: { leftLeg: legs.left(posed, t), rightLeg: legs.right(posed, t) },
    };
  }
}
