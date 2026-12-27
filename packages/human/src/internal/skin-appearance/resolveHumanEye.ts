import type {
  IAutoMovieHumanEyeAppearance,
  IAutoMovieHumanPigmentation,
} from "@automovie/interface";

import { HUMAN_EYE_PATTERN } from "./HUMAN_EYE_PATTERN";
import type { IHumanEyeLook } from "./IHumanEyeLook";
import { deriveHumanSeed } from "./deriveHumanSeed";
import { resolveHumanIris } from "./resolveHumanIris";

/**
 * Look of one eye. What the person states for neither the eye nor both is usual.
 *
 * @param pigmentation Colour of both irises, and what each eye departs in.
 * @param side Which eye.
 * @param seed Pattern of the person. An eye without a seed of its own derives one from it.
 */
export function resolveHumanEye(
  { iris, eyes }: Pick<IAutoMovieHumanPigmentation, "eyes" | "iris">,
  side: "left" | "right",
  seed: number,
): IHumanEyeLook {
  const { iris: own, seed: drawn, ...pattern }: IAutoMovieHumanEyeAppearance = eyes?.[side] ??
    {};
  return {
    palette: resolveHumanIris(own ?? iris),
    pattern: { ...HUMAN_EYE_PATTERN, ...pattern },
    seed: drawn ?? deriveHumanSeed(String(seed), side),
  };
}
