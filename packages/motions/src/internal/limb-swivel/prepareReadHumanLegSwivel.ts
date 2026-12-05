import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLegChain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLegGeometry } from "../limb-chain-placement/prepareHumanLegGeometry";
import { prepareHumanLegSwivel } from "./prepareHumanLegSwivel";

/**
 * The branch and swivel of a leg as shown.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Returns: The reader of the branch and swivel from the shown bones, world
 * frame.
 */
export function prepareReadHumanLegSwivel(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => IAutoMovieMotionHumanLegChain.ISwivel {
  const pelvis: number = AutoMovieEngineBoneIndex.hips;
  const hip: number = AutoMovieEngineBoneIndex[`${side}UpperLeg`];
  const knee: number = AutoMovieEngineBoneIndex[`${side}LowerLeg`];
  const ankle: number = AutoMovieEngineBoneIndex[`${side}Foot`];
  const geometry = prepareHumanLegGeometry(body, side);
  const { prepared, read } = prepareHumanLegSwivel(body, side);
  const axis: IAutoMovieVector3 | undefined =
    body.chains[side === "left" ? "leftLeg" : "rightLeg"]?.hinge;
  const hinge: IAutoMovieVector3 | undefined =
    axis === undefined ? undefined : AutoMovieEngineVector3.normalize(axis);
  return (
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieMotionHumanLegChain.ISwivel => {
    const thigh: IAutoMovieResolvedBone = bones[hip]!;
    const shank: IAutoMovieResolvedBone = bones[knee]!;
    const chain: IAutoMovieHingedChainGeometry = geometry(
      bones[pelvis]!.worldRotation,
      thigh.worldPosition,
      bones[ankle]!.worldPosition,
    );
    const upper: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(chain.upper.worldRotation),
      thigh.worldRotation,
    );
    const lower: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(
        AutoMovieEngineQuaternion.multiply(thigh.worldRotation, chain.midRest),
      ),
      shank.worldRotation,
    );
    const theta: number =
      2 *
      Math.atan2(
        lower.x * hinge!.x + lower.y * hinge!.y + lower.z * hinge!.z,
        lower.w,
      );
    const stops: IAutoMovieHingedArmSwivel.IStop[] =
      prepared(chain.upper).target(chain.target).branches() ?? [
        { theta, shortfall: 0 },
      ];
    const apart: number[] = stops.map((stop): number =>
      Math.abs(
        Math.atan2(Math.sin(stop.theta - theta), Math.cos(stop.theta - theta)),
      ),
    );
    return {
      branch: apart.reduce(
        (best: number, d: number, i: number): number =>
          d < apart[best]! ? i : best,
        0,
      ),
      swivel: read(chain.upper, chain.target, upper, theta),
    };
  };
}
