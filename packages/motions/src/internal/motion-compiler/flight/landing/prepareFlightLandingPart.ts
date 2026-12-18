import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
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

import { prepareHumanPart } from "../../../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../../../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../../body-kinematics/humanPostureHeadingAngles";
import { admitHumanNumericRange } from "../../../human-refusal-diagnostics/admitHumanNumericRange";
import { prepareHumanPostureShort } from "../../../jump/prepareHumanPostureShort";
import { refuseFlightLanding } from "../../../jump/refuseFlightLanding";
import { prepareHumanLegGoal } from "../../../limb-chain-placement/prepareHumanLegGoal";
import { prepareHumanLegReader } from "../../../limb-swivel/prepareHumanLegReader";
import { prepareStandRoot } from "../../../locomotion/prepareStandRoot";
import { prepareHumanShapeBlend } from "../../../pose-shape-blend/prepareHumanShapeBlend";
import { prepareHipJoints } from "../../../rider-placement/equestrian/prepareHipJoints";
import type { IFlightLanding } from "./IFlightLanding";
import { JUMP_LANDING_HEEL_ROLL } from "./JUMP_LANDING_HEEL_ROLL";
import { admitFlightLegKeys } from "./admitFlightLegKeys";

/**
 * A two-foot landing absorbed into a stand: the root sinks on the cubic
 * `1 - (1 - u)³`, whose initial rate meets the touchdown speed over
 * `3 sink / speed`, then rises to the stance on a minimum-jerk share (Flash and
 * Hogan 1985). A foot that touched on its ball lowers its heel about the ball
 * over `JUMP_LANDING_HEEL_ROLL`, extended to the instant the flat ankle enters
 * leg reach. Kept as at aae68a6b2c.
 */
export function prepareFlightLandingPart(
  context: IAutoMovieMotionHumanActionContext,
  landing: IFlightLanding,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { start, end, clockEnd, posture, speed, feet, depth }: IFlightLanding = landing;
  const { body }: IAutoMovieMotionHumanActionContext = context;
  if (depth !== undefined) {
    const admitted = admitHumanNumericRange("depth", depth, {
      kind: "range",
      minimum: 0,
      maximum: 130,
      unit: "deg",
    });
    if (!admitted.success) return admitted;
  }
  const descent = admitHumanNumericRange("speed", speed, {
    kind: "range",
    minimum: 0,
    maximum: null,
    unit: "m/s",
  });
  if (!descent.success) return descent;
  const standing: IAutoMovieVector3 = prepareStandRoot(body)(
    { left: feet.left.ankle, right: feet.right.ankle },
    posture.yaw,
  );
  const hip: ReturnType<ReturnType<typeof prepareHipJoints>> = prepareHipJoints(body)(
    posture.root,
    humanPostureHeading(posture),
    posture.joints.hips,
  );
  let sink: number;
  if (depth === undefined) {
    // jumpLanding's ordinary absorption sits 0.12 hip heights below stance.
    sink =
      speed === 0 ? 0 : posture.root.y - standing.y + 0.12 * body.measure.hipHeight;
  } else {
    const short: ReturnType<ReturnType<typeof prepareHumanPostureShort>> = prepareHumanPostureShort(body)(
      depth,
    );
    sink =
      Math.max(short(hip.left, feet.left.ankle), short(hip.right, feet.right.ankle));
  }
  if (speed > 0 && sink <= 0)
    return refuseFlightLanding("depth", depth ?? sink, "the descent needs positive room to absorb touchdown", context.offset + start, posture.root);
  if (sink < 0)
    return refuseFlightLanding("depth", depth, "touchdown is already deeper than the requested knee flexion", context.offset + start, posture.root);
  const compression: number = speed === 0
    ? sink === 0
      ? 0
      : (end - start) / 2
    : (3 * sink) / speed;
  const lowest: number = start + compression;
  const recover = admitHumanNumericRange("end", end, {
    kind: "range",
    minimum: lowest,
    maximum: null,
    unit: "s",
    open: "minimum",
  });
  if (!recover.success) return recover;
  const ascentRate: number = 1 / (end - lowest);
  const compressionRate: number = compression === 0 ? 0 : 1 / compression;
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const down: IAutoMovieVector3 = {
    ...posture.root,
    y: posture.root.y - sink,
  };
  const rise: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(standing, down);
  const left: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    "left",
    feet.left,
    true,
  );
  const right: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    "right",
    feet.right,
    true,
  );
  // A foot that touched on its ball lowers its heel about it over the roll, bearing on the ball.
  // On a low-speed elevated landing (e.g. a box jump near apex), the hip may still be above
  // flat-foot leg reach at `JUMP_LANDING_HEEL_ROLL`; extend the roll to the exact instant along
  // the landing descent when the flat ankle enters leg reach so the heel lowers smoothly with
  // knee absorption rather than snapping flat while the hip is still at toe-off height.
  const maxLegReach: number = body.measure.thigh + body.measure.shank - 0.002;
  let requiredDrop: number = 0;
  for (const side of ["left", "right"] as const) {
    if (feet[side].touch === undefined) continue;
    const h: IAutoMovieVector3 = hip[side];
    const a: IAutoMovieVector3 = feet[side].ankle;
    const horizSq: number = (h.x - a.x) ** 2 + (h.z - a.z) ** 2;
    const maxDy: number = Math.sqrt(
      Math.max(0, maxLegReach * maxLegReach - horizSq),
    );
    const need: number = h.y - a.y - maxDy;
    if (need > requiredDrop) requiredDrop = need;
  }
  let reachRoll: number = 0;
  if (requiredDrop > 0 && sink > 0 && compression > 0) {
    const reqShare: number = requiredDrop / sink;
    if (reqShare >= 1) {
      reachRoll = compression;
    } else if (speed > 0) {
      // Exact inverse of the cubic compression curve `1 - (1 - u)^3 = reqShare`.
      reachRoll = (1 - Math.cbrt(1 - reqShare)) * compression;
    } else {
      let lo: number = 0;
      let hi: number = 1;
      for (let i: number = 0; i < 24; ++i) {
        const mid: number = 0.5 * (lo + hi);
        if (share(mid) < reqShare) lo = mid;
        else hi = mid;
      }
      reachRoll = hi * compression;
    }
  }
  const roll: number = Math.min(
    end - start,
    Math.max(JUMP_LANDING_HEEL_ROLL, reachRoll),
  );
  const rollRate: number = 1 / roll;
  const rolling = (
    side: "left" | "right",
  ): ((
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieHumanLimbGoal) | undefined => {
    const touch: IFlightLanding["feet"]["left"]["touch"] = feet[side].touch;
    if (touch === undefined) return undefined;
    const turn: ReturnType<typeof AutoMovieCoreQuaternion.prepareSlerp> =
      AutoMovieCoreQuaternion.prepareSlerp(touch.rotation, feet[side].rotation);
    const goal: ReturnType<typeof prepareHumanLegReader> = prepareHumanLegReader(
      body,
      side,
      feet[side].rotation,
      true,
    );
    return (
      posed: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieHumanLimbGoal => {
      const rotation: IAutoMovieQuaternion = turn(
        share((t - start) * rollRate),
      );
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
  };
  const leftRoll: ReturnType<typeof rolling> = rolling("left");
  const rightRoll: ReturnType<typeof rolling> = rolling("right");
  const heading: ReturnType<typeof AutoMovieCoreQuaternion.prepareSlerp> =
    AutoMovieCoreQuaternion.prepareSlerp(
      humanPostureHeading(posture),
      humanPostureHeading({ yaw: posture.yaw, pitch: 0, roll: 0 }),
    );
  // Takeoff's ball pivot dorsiflexes the toes while pushing off, and flight may
  // hold the arms raised. Relax carried toe angles over the heel-roll window and
  // relax upper-body/unheld arm joints back to the body's standing relaxed pose
  // over the recovery ascent so standing recovery never drops arms to raw zero.
  const leftToes: readonly [number, number, number] | undefined = posture.joints.leftToes;
  const rightToes: readonly [number, number, number] | undefined = posture.joints.rightToes;
  const relaxToes: boolean =
    (leftToes !== undefined &&
      (leftToes[0] !== 0 ||
      leftToes[1] !== 0 ||
      leftToes[2] !== 0)) ||
    (rightToes !== undefined &&
      (rightToes[0] !== 0 ||
      rightToes[1] !== 0 ||
      rightToes[2] !== 0));
  const neutralToes: readonly [number, number, number] = [0, 0, 0];
  const touchdownJoints: IAutoMovieMotionHumanPosture["joints"] = {
    ...body.relaxed,
    ...body.upright.joints,
    ...posture.joints,
  };
  const standingJoints: IAutoMovieMotionHumanPosture["joints"] = {
    ...body.relaxed,
    ...body.upright.joints,
  };
  const blendJoints: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(touchdownJoints, standingJoints);
  function read(t: number): IAutoMovieMotionHumanPosture {
    const ascending: boolean = t >= lowest;
    const up: number = ascending ? share((t - lowest) * ascentRate) : 0;
    const u: number = ascending ? 1 : (t - start) * compressionRate;
    const drop: number = speed === 0 ? share(u) : 1 - (1 - u) ** 3;
    const rolled: boolean = t < start + roll;
    let joints: IAutoMovieMotionHumanPosture["joints"] =
      up === 0 ? touchdownJoints : blendJoints(up);
    if (relaxToes) {
      const keep: number = rolled ? 1 - share((t - start) * rollRate) : 0;
      joints = {
        ...joints,
        leftToes:
          keep === 0 || leftToes === undefined
            ? neutralToes
            : [leftToes[0] * keep, leftToes[1] * keep, leftToes[2] * keep],
        rightToes:
          keep === 0 || rightToes === undefined
            ? neutralToes
            : [rightToes[0] * keep, rightToes[1] * keep, rightToes[2] * keep],
      };
    }
    const posed: IAutoMovieMotionHumanPosture = {
      ...posture,
      joints,
      ...humanPostureHeadingAngles(heading(up)),
      root: ascending
        ? AutoMovieCoreVector3.addScaled(down, rise, up)
        : { ...posture.root, y: posture.root.y - sink * drop },
    };
    return {
      ...posed,
      limbs: {
        leftLeg: rolled && leftRoll !== undefined
          ? leftRoll(posed, t)
          : left(posed),
        rightLeg: rolled && rightRoll !== undefined
          ? rightRoll(posed, t)
          : right(posed),
      },
    };
  }
  const admitted = admitFlightLegKeys(
    context,
    read,
    leftRoll === undefined && rightRoll === undefined
      ? [start, lowest, end]
      : [...new Set([start, start + roll, lowest, end])].sort((a, b) => a - b),
  );
  if (!admitted.success) return admitted;
  const name: string = `flightLanding:${start}:${end}`;
  const holdLeft: boolean = context.entry.holds.left !== undefined;
  const holdRight: boolean = context.entry.holds.right !== undefined;
  const channels: IAutoMovieMotionHumanPreparedPosture["channels"] = [
    "root",
    "trunk",
    "head",
    ...(holdLeft ? [] : (["leftArm", "leftHand"] as const)),
    ...(holdRight ? [] : (["rightArm", "rightHand"] as const)),
    "leftLeg",
    "rightLeg",
  ];
  const value = prepareHumanPart({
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
  });
  return { success: true, value };
}
