import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
} from "@automovie/interface";

/**
 * Preserve the original left-then-right limb reduction order.
 */
export const TRAVELLING: readonly AutoMovieHumanoidBone[] = (
  ["left", "right"] as const
).flatMap((side: AutoMovieHumanSide): AutoMovieHumanoidBone[] => [
  `${side}UpperLeg`,
  `${side}LowerLeg`,
  `${side}Foot`,
  `${side}UpperArm`,
  `${side}LowerArm`,
  `${side}Hand`,
]);
