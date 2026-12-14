import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IHumanBendChain } from "../bend-search/IHumanBendChain";
import { readHumanBone } from "../body-kinematics/readHumanBone";
import type { IHumanBendStrainHand } from "./IHumanBendStrainHand";

/** Read the wrist constraint and clinical axes used to score hand strain. */
export function humanBendStrainHandOf(
  chain: IHumanBendChain,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IHumanBendStrainHand {
  const bone: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  return {
    range: AutoMovieCoreKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    ),
    axes: side === "left" ? chain.axes.leftHand : chain.axes.rightHand,
  };
}
