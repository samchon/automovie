import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { placeTransformedPoint } from "../film-shared/placeTransformedPoint";

export function foldRoot(
  base: IAutoMovieTransform,
  root: IAutoMovieTransform | null,
): IAutoMovieTransform {
  if (root === null) return base;
  return {
    translation: placeTransformedPoint(base, root.translation),
    rotation: AutoMovieEngineQuaternion.multiply(base.rotation, root.rotation),
    scale: base.scale,
  };
}
