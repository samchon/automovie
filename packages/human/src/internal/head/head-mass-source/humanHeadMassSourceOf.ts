import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadMassSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadMassSourcePrepare } from "./humanHeadMassSourcePrepare";

/**
 * Author one mass by explicitly preparing its fixed inputs and evaluating its
 * requested cranial power.
 */
export function humanHeadMassSourceOf(
  plan: IAutoMovieHumanHeadLayout,
  density: IAutoMovieHumanHeadMassSource.IDensity,
  faceExponent?: number,
  bottom?: number,
): IAutoMovieViewPart {
  return humanHeadMassSourcePrepare(plan, density, faceExponent, bottom)(
    plan.cranialTapePower,
  );
}
