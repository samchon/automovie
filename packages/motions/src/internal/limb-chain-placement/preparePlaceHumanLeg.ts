import {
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
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLegSwivel } from "../limb-swivel/prepareHumanLegSwivel";
import { prepareHumanLegGeometry } from "./prepareHumanLegGeometry";

/**
 * The leg posed from a held branch and swivel, its ankle at a target.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Returns: The reader of the leg, or null for a degenerate chain, from the
 * pelvis's world rotation, the hip joints' frame, the hip joint, world metres,
 * the ankle's target, world metres, and the branch and swivel.
 */
export function preparePlaceHumanLeg(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  pelvis: IAutoMovieQuaternion,
  hip: IAutoMovieVector3,
  target: IAutoMovieVector3,
  held: IAutoMovieMotionHumanLegChain.ISwivel,
) => IAutoMovieMotionHumanLegChain.IPosed | null {
  const geometry = prepareHumanLegGeometry(body, side);
  const { prepared } = prepareHumanLegSwivel(body, side);
  return (
    pelvis: IAutoMovieQuaternion,
    hip: IAutoMovieVector3,
    target: IAutoMovieVector3,
    held: IAutoMovieMotionHumanLegChain.ISwivel,
  ): IAutoMovieMotionHumanLegChain.IPosed | null => {
    const chain: IAutoMovieHingedChainGeometry = geometry(pelvis, hip, target);
    const reach: IAutoMovieHingedArmSwivel.IPreparedTarget = prepared(
      chain.upper,
    ).target(chain.target);
    const stops: IAutoMovieHingedArmSwivel.IStop[] | null = reach.branches();
    if (stops === null) return null;
    const theta: number = stops[Math.min(held.branch, stops.length - 1)]!.theta;
    const { upper, lower } = reach.pose(theta)(held.swivel);
    return placed(chain, upper, lower);
  };
}

/**
 * Actual leg FK shared by ordinary and fixed-source posing.
 */
function placed(
  chain: Omit<IAutoMovieHingedChainGeometry, "target" | "range">,
  upper: IAutoMovieQuaternion,
  lower: IAutoMovieQuaternion,
): IAutoMovieMotionHumanLegChain.IPosed {
  const thigh: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    chain.upper.worldRotation,
    upper,
  );
  const hip: IAutoMovieVector3 = chain.upper.worldPosition;
  const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    hip,
    AutoMovieEngineQuaternion.rotateVector(thigh, chain.midOffset),
  );
  const shank: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.multiply(thigh, chain.midRest),
    lower,
  );
  return {
    hip,
    knee,
    ankle: AutoMovieEngineVector3.add(
      knee,
      AutoMovieEngineQuaternion.rotateVector(shank, chain.endOffset),
    ),
    thigh,
    shank,
  };
}
