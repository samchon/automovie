import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFoot } from "../../posture/internal/HumanFoot";
import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { walkLeg } from "./walkLeg";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";

/*
 * Keep the forefoot on its authored path as the heel rises within the ankle's
 * range.
 * Parameter body: The performer's foot surface and measured leg segments.
 * Parameter posture: The lowered, balanced posture with the stepping leg's ankle
 * goal.
 * Parameter side: The foot taking the step.
 * Parameter read: The current posture's FK workspace.
 * Parameter dorsal: Available ankle dorsiflexion in degrees. Defaults to the
 * unloaded limit.
 * Parameter solved: The pitch the rule reaches here, solved in preparation
 * (`rangeSteppingFoot.pitch`); searched here when absent.
 * Returns: The posture with a ranged heel and reciprocal toe extension.
 */
export function rangeSteppingFoot(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  read: ReturnType<typeof prepareHumanPoseResolution>,
  dorsal?: number,
  solved?: number,
): IAutoMovieMotionHumanPosture {
  const goal: IAutoMovieHumanLimbGoal = posture.limbs[`${side}Leg`]!;
  const placement: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: goal.point,
    rotation: goal.rotation!,
  };
  const direction: ReturnType<typeof HumanFoot.headingPitch> =
    HumanFoot.headingPitch(placement.rotation);
  const forefoot: IAutoMovieVector3 = prepareHumanFootPoint(body, side, "mtp")(placement);
  const pitch: number =
    solved ??
    walkLeg.heelRise(
      body,
      side,
      hipOf(body, posture, side, read),
      forefoot,
      direction.heading,
      direction.pitch,
      walkLeg.ROCKER,
      dorsal,
    );
  if (pitch === direction.pitch) return posture;
  const foot: IAutoMovieMotionHumanFoot.IPlacement = HumanFoot.pivot(
    body,
    side,
    { type: "socket", socket: "mtp" },
    forefoot,
    direction.heading,
    pitch,
    0,
    HumanFoot.roll(placement.rotation),
  );
  const toes: readonly [number, number, number] = posture.joints[
    `${side}Toes`
  ] ?? [0, 0, 0];
  return {
    ...posture,
    joints: {
      ...posture.joints,
      [`${side}Toes`]: [toes[0] + direction.pitch - pitch, toes[1], toes[2]],
    },
    limbs: {
      ...posture.limbs,
      [`${side}Leg`]: { ...goal, point: foot.ankle, rotation: foot.rotation },
    },
  };
}

/*
 * The heel-rise pitch a stepping foot's rule reaches, for a trajectory of it.
 */
export namespace rangeSteppingFoot {
  /*
   * The pitch the stepping foot's heel rises to under its hip on a posture
   * (`walkLeg.heelRise`, a search): what a trajectory solved at knots keeps, so a
   * read passes it to `rangeSteppingFoot` and searches nothing.
   * Parameter body: The body.
   * Parameter posture: The posture whose leg goal is the stepping foot.
   * Parameter side: The stepping foot.
   * Parameter read: The FK reader.
   * Parameter dorsal: The ankle's dorsal limit, degrees; an unloaded foot's when
   * absent.
   * Returns: The pitch, degrees, negative toes down.
   */
  export function pitch(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    read: ReturnType<typeof prepareHumanPoseResolution>,
    dorsal?: number,
  ): number {
    const goal: IAutoMovieHumanLimbGoal = posture.limbs[`${side}Leg`]!;
    const placement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: goal.point,
      rotation: goal.rotation!,
    };
    const direction: ReturnType<typeof HumanFoot.headingPitch> =
      HumanFoot.headingPitch(placement.rotation);
    return walkLeg.heelRise(
      body,
      side,
      hipOf(body, posture, side, read),
      prepareHumanFootPoint(body, side, "mtp")(placement),
      direction.heading,
      direction.pitch,
      walkLeg.ROCKER,
      dorsal,
    );
  }
}

/*
 * The stepping leg's hip joint on a posture, world metres.
 */
function hipOf(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  read: ReturnType<typeof prepareHumanPoseResolution>,
): IAutoMovieVector3 {
  return hipJoints(
    body,
    posture.root,
    humanPostureHeading(posture),
    posture.joints.hips,
    read(),
  )[side];
}
