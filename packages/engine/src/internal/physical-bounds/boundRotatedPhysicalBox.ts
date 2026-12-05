import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Bound an oriented box by projecting its local half-extents onto world axes. */
export function boundRotatedPhysicalBox(
  center: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  half: IAutoMovieVector3,
): IAutoMoviePhysicalShapeBounds.IResult {
  const x: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    AXIS_X,
  );
  const y: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    AXIS_Y,
  );
  const z: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    AXIS_Z,
  );
  const extent: IAutoMovieVector3 = {
    x: Math.abs(x.x) * half.x + Math.abs(y.x) * half.y + Math.abs(z.x) * half.z,
    y: Math.abs(x.y) * half.x + Math.abs(y.y) * half.y + Math.abs(z.y) * half.z,
    z: Math.abs(x.z) * half.x + Math.abs(y.z) * half.y + Math.abs(z.z) * half.z,
  };
  return {
    min: AutoMovieEngineVector3.subtract(center, extent),
    max: AutoMovieEngineVector3.add(center, extent),
  };
}

const AXIS_X: Readonly<IAutoMovieVector3> = { x: 1, y: 0, z: 0 };
const AXIS_Y: Readonly<IAutoMovieVector3> = { x: 0, y: 1, z: 0 };
const AXIS_Z: Readonly<IAutoMovieVector3> = { x: 0, y: 0, z: 1 };
