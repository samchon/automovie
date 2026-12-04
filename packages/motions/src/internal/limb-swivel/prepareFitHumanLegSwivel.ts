import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLegChain,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareApplyHumanLimbFit } from "../limb-chain-placement/prepareApplyHumanLimbFit";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareReadHumanLegSwivel } from "./prepareReadHumanLegSwivel";

/*
 * The posture's own leg fit (`prepareApplyHumanLimbFit`, the fit a resolve runs) on
 * a pelvis, read as a branch and a swivel.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Returns: The reader, at the pelvis's world rotation, the hip joint, the
 * ankle's target and the point the knee bends toward, world metres, and the
 * foot's world rotation, of the fit's branch and swivel.
 */
export function prepareFitHumanLegSwivel(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  pelvis: IAutoMovieQuaternion,
  hip: IAutoMovieVector3,
  target: IAutoMovieVector3,
  bend: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieMotionHumanLegChain.ISwivel {
  const requested: readonly AutoMovieHumanoidBone[] =
    side === "left"
      ? ["hips", "leftUpperLeg", "leftLowerLeg", "leftFoot"]
      : ["hips", "rightUpperLeg", "rightLowerLeg", "rightFoot"];
  const restHip: IAutoMovieVector3 =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperLeg
        : AutoMovieEngineBoneIndex.rightUpperLeg
    ]!;
  const apply: ReturnType<typeof prepareApplyHumanLimbFit> =
    prepareApplyHumanLimbFit(body, side === "left" ? "leftLeg" : "rightLeg");
  const read: ReturnType<typeof prepareReadHumanLegSwivel> =
    prepareReadHumanLegSwivel(body, side);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  return (
    pelvis: IAutoMovieQuaternion,
    hip: IAutoMovieVector3,
    target: IAutoMovieVector3,
    bend: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieMotionHumanLegChain.ISwivel => {
    const hips: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: {
        translation: AutoMovieEngineVector3.subtract(
          hip,
          AutoMovieEngineQuaternion.rotateVector(pelvis, restHip),
        ),
        rotation: pelvis,
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: [],
    };
    const fitted: IAutoMovieSeededChainFit = apply(
      hips,
      { point: target, bend, rotation },
      [],
    );
    return read(bones(fitted.pose));
  };
}
