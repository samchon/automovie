import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanReadyStance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGuard } from "../body-kinematics/prepareHumanGuard";
import { prepareStandingLegs } from "../foot-support/prepareStandingLegs";
import { prepareStandRoot } from "../locomotion/prepareStandRoot";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";

/**
 * Prepare a planted standing opening posture for a non-neutral performer
 * `ready` preset (`"athletic"` or `"guarded"`).
 *
 * Both presets keep the feet planted on `at.y` via exact two-bone leg goals
 * (`prepareStandingLegs`), flex the knees (`> 22 deg`) and pitch the trunk
 * forward over the base of support so chained actions (`everydayLook`,
 * `gesture`, `Court.*`, `Gait.*`) recognize and preserve the active stance
 * rather than resetting to upright attention-pose.
 */
export function prepareReadyStandPosture(
  body: IAutoMovieMotionHumanBody,
  stance: Exclude<AutoMovieMotionHumanReadyStance, "relaxed">,
  dominantHand: AutoMovieHumanSide,
): (at: IAutoMovieVector3, yaw: number) => IAutoMovieMotionHumanPosture {
  const rootOf: ReturnType<typeof prepareStandRoot> = prepareStandRoot(body);
  const legsOf: ReturnType<typeof prepareStandingLegs> =
    prepareStandingLegs(body);
  const restLeft: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftFoot]!;
  const restRight: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.rightFoot]!;
  const ankleY: number = body.measure.ankleHeight;
  const hipDrop: number =
    (stance === "athletic" ? ATHLETIC_DROP_RATIO : GUARDED_DROP_RATIO) *
    body.measure.hipHeight;
  const lead: AutoMovieHumanSide = dominantHand === "right" ? "left" : "right";
  const guardOf: ReturnType<typeof prepareHumanGuard> | undefined =
    stance === "guarded" ? prepareHumanGuard(body, lead) : undefined;

  const leftLocal: IAutoMovieVector3 =
    stance === "athletic"
      ? { x: restLeft.x + ATHLETIC_WIDTH_DELTA, y: ankleY, z: restLeft.z }
      : {
          x: restLeft.x + GUARDED_WIDTH_DELTA,
          y: ankleY,
          z: restLeft.z + (lead === "left" ? GUARDED_LEAD_Z : GUARDED_REAR_Z),
        };
  const rightLocal: IAutoMovieVector3 =
    stance === "athletic"
      ? { x: restRight.x - ATHLETIC_WIDTH_DELTA, y: ankleY, z: restRight.z }
      : {
          x: restRight.x - GUARDED_WIDTH_DELTA,
          y: ankleY,
          z: restRight.z + (lead === "right" ? GUARDED_LEAD_Z : GUARDED_REAR_Z),
        };

  return (at: IAutoMovieVector3, yaw: number): IAutoMovieMotionHumanPosture => {
    const foot: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: at, yaw });
    const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: foot(leftLocal),
      right: foot(rightLocal),
    };
    const standingRoot: IAutoMovieVector3 = rootOf(feet, yaw);
    const root: IAutoMovieVector3 = {
      x: standingRoot.x,
      y: standingRoot.y - hipDrop,
      z: standingRoot.z,
    };
    const legs: IAutoMovieMotionHumanPosture["limbs"] = legsOf(yaw)(root, feet);
    if (stance === "athletic") {
      return {
        root,
        yaw,
        pitch: ATHLETIC_TRUNK_PITCH,
        roll: 0,
        joints: {
          ...body.upright.joints,
          spine: ATHLETIC_SPINE,
          leftUpperArm: ATHLETIC_UPPER_ARM,
          rightUpperArm: ATHLETIC_UPPER_ARM,
          leftLowerArm: ATHLETIC_LOWER_ARM,
          rightLowerArm: ATHLETIC_LOWER_ARM,
        },
        limbs: legs,
      };
    }
    const base: IAutoMovieMotionHumanPosture = {
      root,
      yaw,
      pitch: GUARDED_TRUNK_PITCH,
      roll: 0,
      joints: {
        ...body.relaxed,
        ...body.upright.joints,
      },
      limbs: legs,
    };
    const arms: ReturnType<ReturnType<typeof prepareHumanGuard>> =
      guardOf!(base);
    return {
      ...base,
      limbs: {
        ...legs,
        ...arms,
      },
    };
  };
}

const ATHLETIC_DROP_RATIO: number = 0.08;
const ATHLETIC_WIDTH_DELTA: number = 0.05;
const ATHLETIC_TRUNK_PITCH: number = 14;
const ATHLETIC_SPINE: readonly [number, number, number] = [6, 0, 0];
const ATHLETIC_UPPER_ARM: readonly [number, number, number] = [28, 18, 0];
const ATHLETIC_LOWER_ARM: readonly [number, number, number] = [72, 0, 0];

const GUARDED_DROP_RATIO: number = 0.06;
const GUARDED_WIDTH_DELTA: number = 0.04;
const GUARDED_LEAD_Z: number = 0.08;
const GUARDED_REAR_Z: number = -0.06;
const GUARDED_TRUNK_PITCH: number = 8;
