import type {
  IAutoMoviePopulationPlacement,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { quaternionFromBasis } from "../rotation/rotationOperations/quaternionFromBasis";
import { UP } from "../vectors/vector3/UP";

/** Apply a selected normal without repeating the support query. */
export function prepareFormationNormalRotation(
  formation: Pick<IAutoMoviePopulationPlacement, "facingDeg" | "lean">,
): (normal: IAutoMovieVector3 | null) => IAutoMovieQuaternion {
  const upright: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle(
    UP,
  )(formation.facingDeg);
  const lean: number = formation.lean ?? 0;
  if (lean === 0) return (): IAutoMovieQuaternion => ({ ...upright });
  let front: IAutoMovieVector3 | undefined;
  return (normal): IAutoMovieQuaternion => {
    if (normal === null || (normal.x === 0 && normal.z === 0)) return { ...upright };
    front ??= AutoMovieGeometryQuaternion.rotateVector(upright, { x: 0, y: 0, z: 1 });
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({
      x: normal.x * lean,
      y: (1 - lean) + normal.y * lean,
      z: normal.z * lean,
    });
    // A nearly vertical slope can make front and up almost parallel.
    // Form the tangent by two cross products to avoid subtracting two
    // almost equal horizontal vectors. A parallel front keeps its yaw axis.
    const side: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(up, front);
    const right: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      side.x === 0 && side.y === 0 && side.z === 0
        ? { x: front.z, y: 0, z: -front.x }
        : side,
    );
    return quaternionFromBasis(right, up, AutoMovieGeometryVector3.cross(right, up));
  };
}
