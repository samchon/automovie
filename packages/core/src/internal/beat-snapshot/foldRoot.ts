import type { IAutoMovieTransform } from "@automovie/interface";

import { placeTransformedPoint } from "../film-shared/placeTransformedPoint";
import { multiply } from "../rotation/quaternion";

export function foldRoot(
  base: IAutoMovieTransform,
  root: IAutoMovieTransform | null,
): IAutoMovieTransform {
  if (root === null) return base;
  return {
    translation: placeTransformedPoint(base, root.translation),
    rotation: multiply(base.rotation, root.rotation),
    scale: base.scale,
  };
}
