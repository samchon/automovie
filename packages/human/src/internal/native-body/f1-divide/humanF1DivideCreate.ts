import type { AutoMovieHumanF1Divide } from "../../../generation/AutoMovieHumanF1Divide";
import type { IHumanDivideReachParams } from "../divide/IHumanDivideReachParams";
import { createHumanDivideSurfaces } from "../divide/createHumanDivideSurfaces";
import { HUMAN_F1_DIVIDE_REACH_PARAMS } from "../f1/HUMAN_F1_DIVIDE_REACH_PARAMS";

/**
 * Every dividing surface of the stored side, bound to F1's default reach preset
 * unless overridden.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Delegates planar half-space and landmarked-capsule construction to `createHumanDivideSurfaces` with injectable reach parameters (`HUMAN_F1_DIVIDE_REACH_PARAMS` by default).
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Thin preset-bound wrapper over the general dividing-surface builder.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No reach constant is embedded in general logic; degenerate directions and non-positive reaches are refused by the general builder.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant forwarding overhead; delegated builder is constant work per surface.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The landmarked surfaces are passed through unchanged without recomputation.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains nothing beyond the returned surface descriptors.
 * @evidence contracts/development/common.md#meaningful-documentation Names the general builder and the F1 reach preset.
 */
export function humanF1DivideCreate(
  input: AutoMovieHumanF1Divide.IInput,
  reaches: IHumanDivideReachParams = HUMAN_F1_DIVIDE_REACH_PARAMS,
): AutoMovieHumanF1Divide.ISurface[] {
  return createHumanDivideSurfaces(input, reaches);
}
