import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  prepareHumanColliderMinima,
} from "../../../collider-placement/bounds/prepareHumanColliderMinima";
import type { IStuntFallFeet } from "./IStuntFallFeet";
import type { IStuntFallFoot } from "./IStuntFallFoot";
import { prepareAtOrigin } from "./prepareAtOrigin";

/**
 * Prepare to stand a posture on planted feet: its root moved so its own feet,
 * on average, come over the planted ones and its lowest collider surface
 * rests on the ground, and each leg held to its planted ankle and foot
 * rotation, so a body rising or sinking on its feet does not slide them.
 * Bind a landing's planted feet and the bone demand for the moving knees.
 * Parameter body: The canonical motion body.
 * Parameter planted: Where the feet stand.
 * Parameter ground: The ground's height, world metres.
 * Returns: The reader of the posture moved, its legs planted, by the posture,
 * its root anywhere, its legs free.
 */
export function prepareStuntFallPlant(
  body: IAutoMovieMotionHumanBody,
  planted: IStuntFallFeet,
  ground: number,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const frames: ReturnType<typeof prepareAtOrigin> = prepareAtOrigin(body, [
    ...body.colliders.bones,
    "leftFoot",
    "rightFoot",
    "leftLowerLeg",
    "rightLowerLeg",
  ]);
  const lowestY: ReturnType<typeof prepareHumanColliderMinima> =
    prepareHumanColliderMinima(body);
  const wanted: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    planted.left.ankle,
    planted.right.ankle,
  )(0.5);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const bones: IAutoMovieResolvedBones = frames(posture);
    const own: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
    )(0.5);
    const root: IAutoMovieVector3 = {
      x: wanted.x - own.x,
      y: ground - lowestY(bones)[0]!,
      z: wanted.z - own.z,
    };
    return {
      ...posture,
      root,
      limbs: {
        ...posture.limbs,
        leftLeg: legAt(
          planted.left,
          bones[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition,
          root,
        ),
        rightLeg: legAt(
          planted.right,
          bones[AutoMovieEngineBoneIndex.rightLowerLeg]!.worldPosition,
          root,
        ),
      },
    };
  };
}

/*
 * One planted leg: the ankle and foot rotation held, the knee bent forward along
 * the foot as far as the shin is long.
 * Parameter foot: Where the foot stands.
 * Parameter shin: The posture's lower leg, world metres, before the root moves.
 * Parameter root: The root the posture stands at.
 */
function legAt(
  foot: IStuntFallFoot,
  shin: IAutoMovieVector3,
  root: IAutoMovieVector3,
): IAutoMovieHumanLimbGoal {
  const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(shin, root);
  // Forward along the foot, as far as the shin is long.
  const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    foot.rotation,
    {
      x: 0,
      y: 0,
      z: AutoMovieEngineVector3.distance(knee, foot.ankle),
    },
  );
  return {
    point: foot.ankle,
    rotation: foot.rotation,
    bend: AutoMovieEngineVector3.add(knee, {
      x: ahead.x,
      y: 0,
      z: ahead.z,
    }),
    planted: true,
  };
}
