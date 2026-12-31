import type {
  IAutoMovieFormationMotionState,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareComposeFormationHeroTransforms } from "./prepareComposeFormationHeroTransforms";

export function prepareComposeFormationHeroTransform(
  base: IAutoMovieTransform,
  anchor: IAutoMovieVector3,
  baseFacingDeg: number = 0,
): (
  source: IAutoMovieTransform,
  motion: IAutoMovieFormationMotionState,
) => IAutoMovieTransform {
  const at = prepareComposeFormationHeroTransforms([base], anchor, baseFacingDeg);
  return (source, motion): IAutoMovieTransform => at(motion)(0, source);
}
