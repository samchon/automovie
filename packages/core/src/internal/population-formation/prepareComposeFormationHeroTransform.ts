import type {
  IAutoMovieFormationMotionState,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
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
  const turn = AutoMovieCoreQuaternion.prepareAxisAngle(UP);
  const place = prepareTransformFormationPoint(
    base.translation,
    anchor,
    baseFacingDeg,
  );
  const inverse = AutoMovieCoreQuaternion.inverse(base.rotation);
  return (source, motion): IAutoMovieTransform => ({
    translation: AutoMovieCoreVector3.add(
      place(motion),
      AutoMovieCoreVector3.subtract(source.translation, base.translation),
    ),
    rotation: AutoMovieCoreQuaternion.multiply(
      turn(baseFacingDeg + motion.facingOffsetDeg),
      AutoMovieCoreQuaternion.multiply(inverse, source.rotation),
    ),
    scale: { ...source.scale },
  });
}
