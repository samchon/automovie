import type {
  IAutoMovieFormationMotionState,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { UP } from "../vectors/vector3/UP";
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
  const yaw = AutoMovieGeometryQuaternion.prepareAxisAngle(UP);
  const { x, y, z } = base.translation;
  return (source, motion): IAutoMovieTransform => {
    const at: IAutoMovieVector3 = place(motion);
    return {
      translation: {
        x: at.x + (source.translation.x - x),
        y: at.y + (source.translation.y - y),
        z: at.z + (source.translation.z - z),
      },
      rotation: AutoMovieGeometryQuaternion.multiply(
        prepareFormationTurn(motion, yaw),
        source.rotation,
      ),
      scale: { ...source.scale },
    };
  };
}
