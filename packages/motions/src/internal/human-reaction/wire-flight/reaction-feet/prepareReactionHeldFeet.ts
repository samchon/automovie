import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_FEET } from "../../../body-kinematics/HUMAN_BONES_FEET";
import {
  HUMAN_BONES_THIGHS,
} from "../../../body-kinematics/HUMAN_BONES_THIGHS";
import type { IHumanPoseBones } from "../../../body-kinematics/IHumanPoseBones";
import {
  prepareAssembleHumanPosture,
} from "../../../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import {
  prepareHumanFootSockets,
} from "../../../foot-support/prepareHumanFootSockets";
import type { ILeg } from "./ILeg";
import { LEGS } from "./LEGS";
import { REACTION_FOOT_FADE } from "./REACTION_FOOT_FADE";
import type { FeetRaised } from "./prepare-reaction-held-feet/FeetRaised";
import type { HeelReader } from "./prepare-reaction-held-feet/HeelReader";
import type { IHeeled } from "./prepare-reaction-held-feet/IHeeled";
import type { IRaise } from "./prepare-reaction-held-feet/IRaise";
import { prepareHeeled } from "./prepare-reaction-held-feet/prepareHeeled";
import { preparePlan } from "./preparePlan";

/**
 * A plan whose feet stay planted until a second.
 *
 * Both legs' goals hold the entry feet until `end`, seconds since the action's
 * start. Over `FADE` after it each goal travels to where the plan's own legs
 * put the foot, so the legs rejoin the fall's shape without a jump. It writes
 * over the composed posture, so the fall's leg joints stay one movement.
 *
 * @param plan The fall's authored root and joint track, with no limb or
 *   digit goals before the planted feet are added.
 * @param entry The entry state, its feet.
 * @param body The body, for the released feet's displayed frames.
 * @param end The second since the action's start the feet stay planted to.
 * @param knee How high above the ankle the knee's hint lies, metres; it
 *   leans ahead along the heading by four tenths of that.
 * @param heels Whether a held foot whose hip rises past its leg's reach
 *   raises its heel about the ball (`heeled`), as a body lifted off its feet
 *   does, instead of leaving the leg short of its foot; false when absent.
 * @returns The plan with its feet held.
 */
export function prepareReactionHeldFeet(
  plan: IAutoMovieMotionHumanActionPlan,
  entry: IAutoMovieMotionHumanEntryState,
  body: IAutoMovieMotionHumanBody,
  end: number,
  knee: number,
  heels: boolean = false,
): IAutoMovieMotionHumanActionPlan {
  // Each held foot's ball on the floor and its leg's full length, read
  // once from the entry, with the plan, for a heel rise.
  function raise(): Record<AutoMovieHumanSide, IRaise> {
    const bones: IAutoMovieResolvedBones = preparePoseBones(body)(entry.pose);
    function of(side: AutoMovieHumanSide): IRaise {
      return {
        ball: prepareHumanFootSockets(body, side)(bones).find(
          (s: IAutoMovieMotionHumanFoot.ISocket): boolean =>
            s.socket === "ball",
        )!.point,
        length:
          AutoMovieEngineVector3.distance(
            body.rest[LEGS[side].upper]!,
            body.rest[LEGS[side].lower]!,
          ) +
          AutoMovieEngineVector3.distance(
            body.rest[LEGS[side].lower]!,
            body.rest[LEGS[side].foot]!,
          ),
      };
    }
    return { left: of("left"), right: of("right") };
  }
  const raising: Record<AutoMovieHumanSide, IRaise> | undefined = heels
    ? raise()
    : undefined;
  const yaw: number = (entry.posture.yaw * Math.PI) / 180;
  const ahead: IAutoMovieVector3 = {
    x: 0.4 * knee * Math.sin(yaw),
    y: knee,
    z: 0.4 * knee * Math.cos(yaw),
  };
  // The feet's world rotations at rest, so a displayed foot's rotation can
  // be stated from its rest as a goal states it.
  const readFeet: IHumanPoseBones = preparePoseBones(body, HUMAN_BONES_FEET);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const share: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const rest: IAutoMovieResolvedBones = readFeet(
    assemble({
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    }).pose,
  );
  // Each foot's pivot of the heel rise, with the entry foot, its ball and its
  // leg's length bound once.
  const heel: Record<AutoMovieHumanSide, ReturnType<typeof prepareHeeled>> | undefined =
    raising === undefined
      ? undefined
      : {
          left: prepareHeeled(
            entry.feet.left,
            raising.left.ball,
            raising.left.length,
          ),
          right: prepareHeeled(
            entry.feet.right,
            raising.right.ball,
            raising.right.length,
          ),
        };
  const lift: HeelReader | undefined =
    heel === undefined ? undefined : prepareHeelRise(heel);
  const released: FeetRaised | undefined =
    lift === undefined ? undefined : lift(plan.posture(end));
  // The feet's rest rotations' inverses, bound once.
  const inverses: Record<AutoMovieHumanSide, IAutoMovieQuaternion> = {
    left: AutoMovieEngineQuaternion.inverse(
      rest[LEGS.left.foot]!.worldRotation,
    ),
    right: AutoMovieEngineQuaternion.inverse(
      rest[LEGS.right.foot]!.worldRotation,
    ),
  };

  function prepareHeelRise(
    pivots: Record<AutoMovieHumanSide, ReturnType<typeof prepareHeeled>>,
  ): HeelReader {
    const readHips: IHumanPoseBones = preparePoseBones(
      body,
      HUMAN_BONES_THIGHS,
    );
    return (posture: IAutoMovieMotionHumanPosture): FeetRaised => {
      const hips: IAutoMovieResolvedBones = readHips(assemble(posture).pose);
      return {
        left: pivots.left(hips[LEGS.left.upper]!.worldPosition),
        right: pivots.right(hips[LEGS.right.upper]!.worldPosition),
      };
    };
  }

  function prepareRead(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
      evaluation?: IAutoMovieMotionHumanEvaluation,
    ): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      if (t >= end + REACTION_FOOT_FADE) return posture;
      const weight: number =
        t <= end ? 0 : share((t - end) / REACTION_FOOT_FADE);
      // The released foot follows the clamped authored shape through the
      // fade. Its bones are direct FK of that shape.
      const shown: IAutoMovieResolvedBones | undefined =
        weight > 0 ? readFeet(assemble(posture).pose) : undefined;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      const raised: FeetRaised | undefined =
        t >= end ? released : lift?.(posture);
      for (const side of ["left", "right"] as const) {
        const leg: ILeg = LEGS[side];
        const entered: IAutoMovieMotionHumanEntryState.IFoot =
          entry.feet[side];
        const lifted: IHeeled | undefined = raised?.[side];
        const foot: IAutoMovieMotionHumanEntryState.IFoot =
          lifted === undefined
            ? entered
            : { ...entered, ankle: lifted.ankle, rotation: lifted.rotation };
        if (lifted !== undefined)
          joints[leg.toes] = [
            lifted.toes * (1 - weight) +
              (posture.joints[leg.toes]?.[0] ?? 0) * weight,
            0,
            0,
          ];
        const point: IAutoMovieVector3 =
          shown === undefined
            ? foot.ankle
            : AutoMovieEngineVector3.prepareLerp(
                foot.ankle,
                shown[leg.foot]!.worldPosition,
              )(weight);
        const rotation: IAutoMovieQuaternion =
          shown === undefined
            ? foot.rotation
            : AutoMovieEngineQuaternion.prepareSlerp(
                foot.rotation,
                AutoMovieEngineQuaternion.multiply(
                  shown[leg.foot]!.worldRotation,
                  inverses[side],
                ),
              )(weight);
        limbs[leg.limb] = {
          point,
          rotation,
          bend: AutoMovieEngineVector3.add(point, ahead),
          planted: weight === 0,
        } satisfies IAutoMovieHumanLimbGoal;
      }
      return { ...posture, joints, limbs };
    };
  }
  return preparePlan(plan, prepareRead);
}
