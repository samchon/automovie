import {
  AutoMovieCoreMath,
  AutoMovieCoreMotionSampling,
  AutoMovieCorePhysicalBalance,
  AutoMovieCorePhysicalRotationVector,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareHumanBalanceReadingPlacement } from "../../balance-reading/prepareHumanBalanceReadingPlacement";
import { HUMAN_POSTURE_KNEE } from "../../body-kinematics/HUMAN_POSTURE_KNEE";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { prepareHumanPostureShort } from "../../jump/prepareHumanPostureShort";
import { refuseFlightLanding } from "../../jump/refuseFlightLanding";
import { prepareHumanLegGoal } from "../../limb-chain-placement/prepareHumanLegGoal";
import { prepareHumanLegReader } from "../../limb-swivel/prepareHumanLegReader";
import { prepareStandRoot } from "../../locomotion/prepareStandRoot";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHipJoints } from "../../rider-placement/equestrian/prepareHipJoints";
import { FLIGHT_LAND_HEEL_DOWN } from "./FLIGHT_LAND_HEEL_DOWN";
import type { IFlightLandFoot } from "./IFlightLandFoot";
import { admitFlightLandLegs } from "./admitFlightLandLegs";
import type { IFlightLandTouchdown } from "./prepareFlightLandTouchdown";
import {
  type ILandingDescentCourse,
  type ILandingSettling,
  prepareLandingDescent,
} from "./prepareLandingDescent";
import {
  type ILandingPressureCourse,
  prepareLandingPressure,
} from "./prepareLandingPressure";

type Angles = readonly [number, number, number];

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** A touchdown on its bearing feet. */
export interface IFlightLandFeet {
  /** The second of the touchdown on the performer's clock. */
  readonly start: number;

  /** The second the body stands. */
  readonly end: number;

  /** The clock's last second. */
  readonly clockEnd: number;

  /** The arriving body. */
  readonly touchdown: IFlightLandTouchdown;

  /** The feet that bear it, one or both. */
  readonly feet: Partial<Record<AutoMovieHumanSide, IFlightLandFoot>>;

  /** The height of their support, world metres. */
  readonly ground: number;

  /** The knee's deepest flexion, degrees; the source's travel when absent. */
  readonly depth?: number;

  /** The support; the ground when absent. */
  readonly on?: IAutoMovieMotionHumanContactWindowPropSupport;
}

/** Where a landing body comes to rest and how it gets there. */
interface IArrival {
  readonly descent: ILandingDescentCourse;
  readonly pressure: ILandingPressureCourse;

  /** The resting root, world metres. */
  readonly rest: IAutoMovieVector3;
}

/**
 * Absorb a touchdown over the planted feet that bear it.
 *
 * {@link prepareLandingDescent} settles the height, the trunk's attitude and the
 * joints from what they are and how fast they move at the touchdown, and
 * {@link prepareLandingPressure} carries the mass centre to rest over its centre
 * of pressure. Feet that do not reach under that point cannot stop the body: it
 * then settles level over the feet on the same system, and a warning states how
 * far outside them the ground would have to push.
 *
 * A foot that touched with its ball turns about it until the heel is down, after
 * the time players take ({@link FLIGHT_LAND_HEEL_DOWN}) or when the sinking hip
 * first lets the leg reach the flat foot, whichever is later. The turn is the
 * quintic without end speeds of `SwingFoot::reset` (`pitchLandingChunk_`) in
 * `jrl-umi3218/lipm_walking_controller` at 92700d78, `src/SwingFoot.cpp`
 * (BSD-2-Clause), the minimum-jerk share.
 *
 * On one foot the other leg keeps the pose it came with.
 *
 * @param context The performer.
 * @param landing The touchdown, its feet and the clock.
 * @param path The operand's address, for the findings.
 * @returns The landing, or a finding for a depth the touchdown has passed
 *   already, a foot its leg cannot reach or a free foot that would scuff.
 */
export function prepareFlightLandFeet(
  context: IAutoMovieMotionHumanActionContext,
  landing: IFlightLandFeet,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { start, end, clockEnd, ground, depth }: IFlightLandFeet = landing;
  const { posture, velocity, motion }: IFlightLandTouchdown = landing.touchdown;
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const filmTime: number = context.offset + start;
  const seconds: number = end - start;
  const bearing: readonly (readonly [AutoMovieHumanSide, IFlightLandFoot])[] =
    SIDES.flatMap((side) => {
      const foot: IFlightLandFoot | undefined = landing.feet[side];
      return foot === undefined ? [] : [[side, foot] as const];
    });
  const sides: readonly AutoMovieHumanSide[] = bearing.map(([side]) => side);
  const free: AutoMovieHumanSide | undefined = SIDES.find(
    (side): boolean => !sides.includes(side),
  );

  const stance: IAutoMovieMotionHumanPosture["joints"] = {
    ...body.relaxed,
    ...body.upright.joints,
  };
  if (free !== undefined)
    for (const part of ["UpperLeg", "LowerLeg", "Foot", "Toes"] as const)
      stance[`${free}${part}`] = posture.joints[`${free}${part}`] ?? [0, 0, 0];
  const upright: IAutoMovieQuaternion = humanPostureHeading({
    yaw: posture.yaw,
    pitch: 0,
    roll: 0,
  });
  const flat: Partial<Record<AutoMovieHumanSide, ReturnType<typeof prepareHumanLegGoal>>> =
    Object.fromEntries(
      bearing.map(([side, foot]) => [
        side,
        prepareHumanLegGoal(body, side, foot, true),
      ]),
    );
  const short: ReturnType<typeof prepareHumanPostureShort> =
    prepareHumanPostureShort(body);
  const least: ReturnType<typeof short> = short(HUMAN_POSTURE_KNEE);
  const hipsAt: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  const hips: ReturnType<typeof hipsAt> = hipsAt(
    posture.root,
    humanPostureHeading(posture),
    posture.joints.hips,
  );
  const place: ReturnType<typeof prepareHumanBalanceReadingPlacement> =
    prepareHumanBalanceReadingPlacement(body, undefined, undefined, sides, "planted");
  const centreOf = (posed: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    place(posed).centre;

  const over: IAutoMovieVector3 = stand();
  const stood: ReturnType<typeof place> = place(resting(over));
  /** The root from the mass centre, standing. */
  const carried: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    over,
    stood.centre,
  );
  if (free !== undefined) {
    // One foot bears with the mass centre over its sole.
    const [side, foot]: (typeof bearing)[number] = bearing[0]!;
    const sole: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      foot.ankle,
      AutoMovieCoreQuaternion.rotateVector(
        foot.rotation,
        prepareHumanFootOffset(body, side, "sole")(),
      ),
    );
    over.x += sole.x - stood.centre.x;
    over.z += sole.z - stood.centre.z;
    over.y -= drop(over);
    if (!Number.isFinite(over.y))
      return refuseFlightLanding(
        `${path}.props.feet`,
        side,
        "the bearing leg cannot stand over its sole",
        filmTime,
        sole,
      );
  }
  const centre: IAutoMovieVector3 = centreOf(posture);
  const leaving: IAutoMovieVector3 = motion(centreOf);

  const first: IArrival | null = arrive(over);
  if (first === null) return tooDeep(over);
  const outside: number = AutoMovieCorePhysicalBalance.prepareExcess(
    AutoMovieCoreMath.prepareConvexHull2D()(stood.base),
  )(first.pressure.point);
  const stops: boolean = outside === 0;
  let settled: IArrival = first;
  if (stops) {
    const { point }: ILandingPressureCourse = first.pressure;
    const rest: IAutoMovieVector3 = {
      x: point.x + carried.x,
      y: over.y,
      z: point.z + carried.z,
    };
    const lower: number = drop(rest);
    rest.y -= free === undefined ? Math.max(0, lower) : lower;
    const second: IArrival | null = Number.isFinite(rest.y) ? arrive(rest) : null;
    if (second === null) return tooDeep(rest);
    settled = second;
  }
  const { descent, pressure, rest }: IArrival = settled;
  /** The root's own offset and rate that the system takes to nothing. */
  const root: {
    readonly offset: IAutoMovieVector3;
    readonly velocity: IAutoMovieVector3;
  } = stops
    ? {
        offset: {
          x: posture.root.x - centre.x - carried.x,
          y: posture.root.y - rest.y,
          z: posture.root.z - centre.z - carried.z,
        },
        velocity: {
          x: velocity.x - leaving.x,
          y: velocity.y,
          z: velocity.z - leaving.z,
        },
      }
    : {
        offset: AutoMovieCoreVector3.subtract(posture.root, rest),
        velocity,
      };

  const turned: IAutoMovieQuaternion = humanPostureHeading(posture);
  const tilt: IAutoMovieVector3 = AutoMovieCorePhysicalRotationVector.log(
    AutoMovieCoreQuaternion.multiply(
      turned,
      AutoMovieCoreQuaternion.inverse(upright),
    ),
  );
  const tilting: IAutoMovieVector3 = AutoMovieCorePhysicalRotationVector.derivative(
    tilt,
    motion((posed): IAutoMovieVector3 =>
      AutoMovieCorePhysicalRotationVector.log(
        AutoMovieCoreQuaternion.multiply(
          humanPostureHeading(posed),
          AutoMovieCoreQuaternion.inverse(turned),
        ),
      ),
    ),
  );
  const joints: readonly {
    readonly bone: AutoMovieHumanoidBone;
    readonly rest: Angles;
    readonly offset: IAutoMovieVector3;
    readonly velocity: IAutoMovieVector3;
  }[] = [
    ...new Set([
      ...(Object.keys(stance) as AutoMovieHumanoidBone[]),
      ...(Object.keys(posture.joints) as AutoMovieHumanoidBone[]),
    ]),
  ].map((bone) => {
    const rest: Angles = stance[bone] ?? [0, 0, 0];
    const angles = ({ joints }: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
      const [x, y, z]: Angles = joints[bone] ?? rest;
      return { x, y, z };
    };
    return {
      bone,
      rest,
      offset: AutoMovieCoreVector3.subtract(angles(posture), {
        x: rest[0],
        y: rest[1],
        z: rest[2],
      }),
      velocity: motion(angles),
    };
  });

  const rolling: readonly (readonly [AutoMovieHumanSide, IFlightLandFoot])[] =
    bearing.filter(([, { touch }]): boolean => touch !== undefined);
  const until: number = descent.bottom ?? seconds;
  const reached: number = rolling.length === 0 || !stretched(0)
    ? 0
    : stretched(until)
      ? seconds
      : AutoMovieCoreMath.bracketedBisection(stretched, 0, until, Number.MIN_VALUE);
  const roll: number = Math.min(
    seconds,
    Math.max(FLIGHT_LAND_HEEL_DOWN, reached),
  );
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const legs: readonly (readonly [`${AutoMovieHumanSide}Leg`, ReturnType<typeof leg>])[] =
    bearing.map(([side, foot]) => [`${side}Leg`, leg(side, foot)] as const);
  const toes: readonly (readonly [AutoMovieHumanoidBone, Angles])[] = sides.flatMap(
    (side) => {
      const angles: Angles | undefined = posture.joints[`${side}Toes`];
      return angles?.some((angle): boolean => angle !== 0) === true
        ? [[`${side}Toes`, angles] as const]
        : [];
    },
  );

  const keys: readonly number[] = [
    0,
    ...(rolling.length !== 0 || toes.length !== 0 ? [roll] : []),
    ...(descent.bottom === undefined ? [] : [descent.bottom]),
    seconds,
  ]
    .sort((a, b) => a - b)
    .map((t): number => start + t);
  const admitted: ReturnType<typeof admitFlightLandLegs> = admitFlightLandLegs(
    context,
    read,
    { times: keys, sides, ground },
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
  return withContactWarnings(
    {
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
        contacts: sides.map((side) => ({
          part: `${side}Foot`,
          kind: "plant",
          start: start / clockEnd,
          end: end / clockEnd,
          support: landing.on ?? { kind: "ground", height: ground },
        })),
        ends: { kind: "standing" },
      }),
    },
    stops
      ? {}
      : {
          warnings: [
            toHumanMotionError(
              {
                kind: "reach",
                axis: `${path}.props.feet`,
                value: outside,
                reason: `the ground would have to push ${outside.toFixed(3)} m outside the bearing feet to stop this arrival`,
                fix: "land with the feet farther along the way, or step on from the landing",
              },
              filmTime,
              first.pressure.point,
              "warning",
            ),
          ],
        },
  );

  /** A quiet two-footed stance, or the touchdown's height over one foot. */
  function stand(): IAutoMovieVector3 {
    const { left, right }: IFlightLandFeet["feet"] = landing.feet;
    return left === undefined || right === undefined
      ? { ...posture.root }
      : {
          ...prepareStandRoot(body)(
            { left: left.ankle, right: right.ankle },
            posture.yaw,
          ),
        };
  }

  /** The stance the landing ends in. */
  function resting(at: IAutoMovieVector3): IAutoMovieMotionHumanPosture {
    const posed: IAutoMovieMotionHumanPosture = {
      ...posture,
      pitch: 0,
      roll: 0,
      root: at,
      joints: stance,
    };
    return {
      ...posed,
      limbs: Object.fromEntries(
        sides.map((side) => [`${side}Leg`, flat[side]!(posed)]),
      ),
    };
  }

  /** How far a standing root must sink for its bearing knees to bend at all. */
  function drop(at: IAutoMovieVector3): number {
    const joints: ReturnType<typeof hipsAt> = hipsAt(at, upright, stance.hips);
    return Math.max(
      ...bearing.map(([side, { ankle }]): number => least(joints[side], ankle)),
    );
  }

  /** Settle over a resting root. Null when no travel is left to stop in. */
  function arrive(at: IAutoMovieVector3): IArrival | null {
    const height: number = at.y - carried.y - ground;
    const bend: ReturnType<typeof short> | undefined =
      depth === undefined ? undefined : short(depth);
    const descent: ILandingDescentCourse | null = prepareLandingDescent({
      offset: posture.root.y - at.y,
      velocity: velocity.y,
      travel:
        bend === undefined
          ? prepareLandingDescent.TRAVEL * height
          : at.y -
            posture.root.y +
            Math.max(
              ...bearing.map(([side, { ankle }]): number =>
                bend(hips[side], ankle),
              ),
            ),
      seconds,
    });
    return descent === null
      ? null
      : {
          descent,
          rest: at,
          pressure: prepareLandingPressure({
            centre: { ...centre, y: centre.y - ground },
            velocity: leaving,
            rest: height,
            descent,
            seconds,
          }),
        };
  }

  function tooDeep(
    at: IAutoMovieVector3,
  ): ReturnType<typeof refuseFlightLanding> {
    return refuseFlightLanding(
      `${path}.props.depth`,
      depth ?? at.y - posture.root.y,
      "touchdown is already at the depth the landing may reach",
      filmTime,
      posture.root,
    );
  }

  /** The root at a second after the touchdown. */
  function position(t: number): IAutoMovieVector3 {
    const { held, carried: moved }: ILandingSettling = descent.settle(t);
    const offset: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      AutoMovieCoreVector3.scale(root.offset, held),
      root.velocity,
      moved,
    );
    if (!stops) return AutoMovieCoreVector3.add(rest, offset);
    const way: IAutoMovieVector3 = pressure.way(t);
    return {
      x: centre.x + carried.x + way.x + offset.x,
      y: rest.y + offset.y,
      z: centre.z + carried.z + way.z + offset.z,
    };
  }

  /** Whether a heel that is still up would stretch its leg, flat. */
  function stretched(t: number): boolean {
    const moved: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      position(t),
      posture.root,
    );
    return rolling.some(
      ([side, { ankle }]): boolean =>
        least(AutoMovieCoreVector3.add(hips[side], moved), ankle) > 0,
    );
  }

  /** A leg's goal: its foot about the ball until flat, then planted. */
  function leg(
    side: AutoMovieHumanSide,
    { touch, rotation: level }: IFlightLandFoot,
  ): (
    posed: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieHumanLimbGoal {
    const planted: ReturnType<typeof prepareHumanLegGoal> = flat[side]!;
    if (touch === undefined) return (posed) => planted(posed);
    const turn: ReturnType<typeof AutoMovieCoreQuaternion.prepareSlerp> =
      AutoMovieCoreQuaternion.prepareSlerp(touch.rotation, level);
    const goal: ReturnType<typeof prepareHumanLegReader> = prepareHumanLegReader(
      body,
      side,
      level,
      true,
    );
    return (posed, t) => {
      if (t >= roll) return planted(posed);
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
    const { held, carried: moved }: ILandingSettling = descent.settle(t);
    const kept: number = t < roll ? 1 - share(t / roll) : 0;
    const shown: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, rest, offset, velocity } of joints)
      shown[bone] = [
        rest[0] + offset.x * held + velocity.x * moved,
        rest[1] + offset.y * held + velocity.y * moved,
        rest[2] + offset.z * held + velocity.z * moved,
      ];
    for (const [bone, angles] of toes)
      shown[bone] = [angles[0] * kept, angles[1] * kept, angles[2] * kept];
    const posed: IAutoMovieMotionHumanPosture = {
      ...posture,
      ...humanPostureHeadingAngles(
        AutoMovieCoreQuaternion.multiply(
          AutoMovieCorePhysicalRotationVector.exp(
            AutoMovieCoreVector3.addScaled(
              AutoMovieCoreVector3.scale(tilt, held),
              tilting,
              moved,
            ),
          ),
          upright,
        ),
      ),
      joints: shown,
      root: position(t),
    };
    return {
      ...posed,
      limbs: Object.fromEntries(legs.map(([limb, goal]) => [limb, goal(posed, t)])),
    };
  }
}
