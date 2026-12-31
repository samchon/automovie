import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { invertFrame } from "../model-runtime/invertFrame";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion/rotateVector";

/**
 * Carry places between a drawing at its stated size and the link that holds its part.
 *
 * A directed vector is reflected and turned and keeps its length, so a slope stays one for each
 * metre of the stated size.
 */
export function preparePartPlacement(
  { frameInLink, mirror: [x, y, z] = [1, 1, 1], scale = 1 }: Pick<
    IAutoMovieGeometryPartCompiled.IBoundary, "frameInLink" | "mirror" | "scale"
  >,
): {
  readonly point: (place: IAutoMovieVector3) => IAutoMovieVector3;
  readonly direction: (vector: IAutoMovieVector3) => IAutoMovieVector3;
  /** The place at the stated size of a point in the link. */
  readonly back: (point: IAutoMovieVector3) => IAutoMovieVector3;
} {
  const { translation, rotation } = frameInLink;
  const out = preparePoint({ position: translation, rotation });
  const inverse = invertFrame(frameInLink);
  const into = preparePoint({ position: inverse.translation, rotation: inverse.rotation });
  return {
    point: (place) => out({
      x: x * scale * place.x, y: y * scale * place.y, z: z * scale * place.z,
    }),
    direction: (vector) => rotateVector(rotation, {
      x: x * vector.x, y: y * vector.y, z: z * vector.z,
    }),
    back: (point) => {
      const own: IAutoMovieVector3 = into(point);
      return { x: (x * own.x) / scale, y: (y * own.y) / scale, z: (z * own.z) / scale };
    },
  };
}
