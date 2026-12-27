import type { IAutoMovieRigShare } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import type { IHumanFigure } from "./IHumanFigure";

/**
 * Turns of the trunk and of the head, each divided over two joints.
 *
 * A joint takes the share that its range has in the sum of both, so both meet their
 * upper bounds together. This follows from the ranges and was not measured.
 */
export function figureShares(
  { limits }: Pick<IHumanFigure, "limits">,
): readonly IAutoMovieRigShare[] {
  const { SHARES } = AutoMovieHumanRigIds;
  const share = (
    id: string,
    lower: string,
    upper: string,
    axis: ClinicalAxis,
  ): IAutoMovieRigShare =>
    divide(limits, id, lower, upper, axis);
  return [
    share(SHARES.trunkFlexion, "spine", "chest", "flexion"),
    share(SHARES.trunkBend, "spine", "chest", "abduction"),
    share(SHARES.trunkTurn, "spine", "chest", "twist"),
    share(SHARES.headFlexion, "neck", "head", "flexion"),
    share(SHARES.headBend, "neck", "head", "abduction"),
    share(SHARES.headTurn, "neck", "head", "twist"),
  ];
}

function divide(
  limits: IHumanFigure["limits"],
  id: string,
  lower: string,
  upper: string,
  axis: ClinicalAxis,
): IAutoMovieRigShare {
  const [first, second] = [lower, upper].map(
    (bone): number => limits[bone]![axis]!.max,
  ) as [number, number];
  // Two joints that both turn no way at all have no ratio, and each keeps a half.
  const part: number = first + second > 0 ? first / (first + second) : 0.5;
  // The last part is what the first leaves, so both sum to 1 exactly.
  return {
    id,
    parts: [
      { coordinate: { of: lower, axis }, share: part },
      { coordinate: { of: upper, axis }, share: 1 - part },
    ],
  };
}
