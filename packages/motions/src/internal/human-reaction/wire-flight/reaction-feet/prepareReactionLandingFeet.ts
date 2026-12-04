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
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_BONES_FEET } from "../../../body-kinematics/HUMAN_BONES_FEET";
import type { IHumanPoseBones } from "../../../../posture/internal/IHumanPoseBones";
import {
  prepareAssembleHumanPosture,
} from "../../../../posture/internal/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../../../posture/internal/preparePoseBones";
import type { ILeg } from "./ILeg";
import { LEGS } from "./LEGS";
import { REACTION_FOOT_FADE } from "./REACTION_FOOT_FADE";
import { preparePlan } from "./preparePlan";

/**
 * A plan whose feet arrive on the floor and stand there: from `start` to the
 * end both legs' goals hold the feet at their floor placements; over `FADE`
 * before it, each goal travels from where the plan's own legs put the foot,
 * so the legs leave the flight's shape without a jump. The arrival is the
 * reverse of `hold`'s release, and the root must already be at rest over
 * the placements from `start`.
 * Parameter plan: The authored root and joint track, with no leg goals.
 * Parameter body: The body, for the arriving feet's displayed frames.
 * Parameter feet: Each foot's ankle on the floor and its world rotation from
 * rest.
 * Parameter start: The second since the action's start the feet stand from.
 * Parameter knee: How high above the ankle the knee's hint lies, metres; it
 * leans ahead along `yaw` by four tenths of that.
 * Parameter yaw: The standing heading, degrees.
 * Returns: The plan with its feet landed.
 */
export function prepareReactionLandingFeet(
  plan: IAutoMovieMotionHumanActionPlan,
  body: IAutoMovieMotionHumanBody,
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
  >,
  start: number,
  knee: number,
  yaw: number,
): IAutoMovieMotionHumanActionPlan {
  const heading: number = (yaw * Math.PI) / 180;
  const ahead: IAutoMovieVector3 = {
    x: 0.4 * knee * Math.sin(heading),
    y: knee,
    z: 0.4 * knee * Math.cos(heading),
  };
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
  const fading: number = start - REACTION_FOOT_FADE;
  // The feet's rest rotations' inverses, bound once.
  const inverses: Record<AutoMovieHumanSide, IAutoMovieQuaternion> = {
    left: AutoMovieEngineQuaternion.inverse(
      rest[LEGS.left.foot]!.worldRotation,
    ),
    right: AutoMovieEngineQuaternion.inverse(
      rest[LEGS.right.foot]!.worldRotation,
    ),
  };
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
      if (t <= fading) return posture;
      const weight: number =
        t >= start ? 1 : share((t - fading) / REACTION_FOOT_FADE);
      const shown: IAutoMovieResolvedBones | undefined =
        weight < 1 ? readFeet(assemble(posture).pose) : undefined;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      for (const side of ["left", "right"] as const) {
        const leg: ILeg = LEGS[side];
        const foot: IAutoMovieMotionHumanFoot.IPlacement = feet[side];
        const point: IAutoMovieVector3 =
          shown === undefined
            ? foot.ankle
            : AutoMovieEngineVector3.prepareLerp(
                shown[leg.foot]!.worldPosition,
                foot.ankle,
              )(weight);
        const rotation: IAutoMovieQuaternion =
          shown === undefined
            ? foot.rotation
            : AutoMovieEngineQuaternion.prepareSlerp(
                AutoMovieEngineQuaternion.multiply(
                  shown[leg.foot]!.worldRotation,
                  inverses[side],
                ),
                foot.rotation,
              )(weight);
        limbs[leg.limb] = {
          point,
          rotation,
          bend: AutoMovieEngineVector3.add(point, ahead),
          planted: weight === 1,
        } satisfies IAutoMovieHumanLimbGoal;
      }
      return { ...posture, limbs };
    };
  }
  return preparePlan(plan, prepareRead);
}
