import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieRigShare,
} from "@automovie/interface";

import { AutoMovieHumanDefaultHumanoidRom } from "../../rom/AutoMovieHumanDefaultHumanoidRom";
import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";

/**
 * Turns of the trunk and of the head, each divided over two joints.
 *
 * A joint takes the share that its range has in the sum of both, so both meet their
 * upper bounds together. This follows from the ranges and was not measured.
 */
export function figureShares(): readonly IAutoMovieRigShare[] {
  const { SHARES } = AutoMovieHumanRigIds;
  return [
    share(SHARES.trunkFlexion, "spine", "chest", "flexion"),
    share(SHARES.trunkBend, "spine", "chest", "abduction"),
    share(SHARES.trunkTurn, "spine", "chest", "twist"),
    share(SHARES.headFlexion, "neck", "head", "flexion"),
    share(SHARES.headBend, "neck", "head", "abduction"),
    share(SHARES.headTurn, "neck", "head", "twist"),
  ];
}

function share(
  id: string,
  lower: AutoMovieHumanoidBone,
  upper: AutoMovieHumanoidBone,
  axis: AutoMovieClinicalAxis,
): IAutoMovieRigShare {
  const [first, second] = [lower, upper].map(
    (bone): number => AutoMovieHumanDefaultHumanoidRom[bone]![axis]!.max,
  ) as [number, number];
  const part: number = first / (first + second);
  // The last part is what the first leaves, so both sum to 1 exactly.
  return {
    id,
    parts: [
      { coordinate: { of: lower, axis }, share: part },
      { coordinate: { of: upper, axis }, share: 1 - part },
    ],
  };
}
