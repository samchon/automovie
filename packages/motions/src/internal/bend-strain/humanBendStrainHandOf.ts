import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import type { IHumanBendChain } from "../../compose/internal/IHumanBendChain";
import type { IHumanBendStrainHand } from "./IHumanBendStrainHand";

/*
 * The hand's range and axes, as the strain reads them.
 * Parameter chain: The prepared chain.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The range and the axes.
 */
export function humanBendStrainHandOf(
  chain: IHumanBendChain,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IHumanBendStrainHand {
  const bone: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  return {
    range: AutoMovieEngineKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    ),
    axes: side === "left" ? chain.axes.leftHand : chain.axes.rightHand,
  };
}
