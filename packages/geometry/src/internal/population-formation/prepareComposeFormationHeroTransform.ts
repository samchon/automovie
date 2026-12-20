import type {
  IAutoMovieFormationMotionState,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { UP } from "../vectors/vector3/UP";
import { prepareTransformFormationPoint } from "./prepareTransformFormationPoint";

export function prepareComposeFormationHeroTransform(
  base: IAutoMovieTransform,
  anchor: IAutoMovieVector3,
  baseFacingDeg: number = 0,
): (
  source: IAutoMovieTransform,
  motion: IAutoMovieFormationMotionState,
) => IAutoMovieTransform {
  const turn = AutoMovieGeometryQuaternion.prepareAxisAngle(UP);
  const place = prepareTransformFormationPoint(
    base.translation,
    anchor,
    baseFacingDeg,
  );
  const inverse = AutoMovieGeometryQuaternion.inverse(base.rotation);
  return (source, motion): IAutoMovieTransform => ({
    translation: AutoMovieGeometryVector3.add(
      place(motion),
      AutoMovieGeometryVector3.subtract(source.translation, base.translation),
    ),
    rotation: AutoMovieGeometryQuaternion.multiply(
      turn(baseFacingDeg + motion.facingOffsetDeg),
      AutoMovieGeometryQuaternion.multiply(inverse, source.rotation),
    ),
    scale: { ...source.scale },
  });
}
