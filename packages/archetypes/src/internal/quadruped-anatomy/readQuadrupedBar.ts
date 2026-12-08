import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IQuadrupedBar } from "./IQuadrupedBar";

/**
 * Read a placed capsule or cylinder part's axis ends and radius.
 *
 * The primitive's axis is its local +Y, centred on the part's translation, so
 * its ends lie half its height either way along the rotated +Y.
 */
export function readQuadrupedBar(part: IAutoMovieModelPart): IQuadrupedBar {
  const geometry: IAutoMovieModelPart["geometry"] = part.geometry;
  if (
    part.transform === null ||
    geometry.type !== "primitive" ||
    (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder")
  )
    throw new RangeError(`The ${part.id} is not a placed bar`);
  const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    part.transform.rotation,
    { x: 0, y: geometry.shape.height / 2, z: 0 },
  );
  return {
    from: AutoMovieEngineVector3.subtract(part.transform.translation, half),
    to: AutoMovieEngineVector3.add(part.transform.translation, half),
    radius: geometry.shape.radius,
  };
}
