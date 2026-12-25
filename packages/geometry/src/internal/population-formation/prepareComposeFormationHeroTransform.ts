import type {
  IAutoMovieFormationMotionState,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { prepareFormationTurn } from "./prepareFormationTurn";
import { prepareTransformFormationPoint } from "./prepareTransformFormationPoint";

export function prepareComposeFormationHeroTransform(
  base: IAutoMovieTransform,
  anchor: IAutoMovieVector3,
  baseFacingDeg: number = 0,
): (
  source: IAutoMovieTransform,
  motion: IAutoMovieFormationMotionState,
) => IAutoMovieTransform {
  const place = prepareTransformFormationPoint(
    base.translation,
    anchor,
    baseFacingDeg,
  );
  return (source, motion): IAutoMovieTransform => ({
    translation: AutoMovieGeometryVector3.add(
      place(motion),
      AutoMovieGeometryVector3.subtract(source.translation, base.translation),
    ),
    rotation: AutoMovieGeometryQuaternion.multiply(
      prepareFormationTurn(motion),
      source.rotation,
    ),
    scale: { ...source.scale },
  });
}
