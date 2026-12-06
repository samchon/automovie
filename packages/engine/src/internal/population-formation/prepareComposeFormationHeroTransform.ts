import type {
  IAutoMovieFormationMotionState,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../vectors/vector3/UP";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { prepareTransformFormationPoint } from "./prepareTransformFormationPoint";

export function prepareComposeFormationHeroTransform(
  base: IAutoMovieTransform,
  anchor: IAutoMovieVector3,
  baseFacingDeg: number = 0,
): (
  source: IAutoMovieTransform,
  motion: IAutoMovieFormationMotionState,
) => IAutoMovieTransform {
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  const place = prepareTransformFormationPoint(
    base.translation,
    anchor,
    baseFacingDeg,
  );
  const inverse = AutoMovieEngineQuaternion.inverse(base.rotation);
  return (source, motion): IAutoMovieTransform => ({
    translation: AutoMovieEngineVector3.add(
      place(motion),
      AutoMovieEngineVector3.subtract(source.translation, base.translation),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(
      turn(baseFacingDeg + motion.facingOffsetDeg),
      AutoMovieEngineQuaternion.multiply(inverse, source.rotation),
    ),
    scale: { ...source.scale },
  });
}
