import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalHull } from "../../../physics/AutoMovieEnginePhysicalHull";
import { PHYSICAL_HULL_SOURCE_POINTS } from "../../convex-hull/physical-hull/PHYSICAL_HULL_SOURCE_POINTS";
import { buildPhysicalHullFaces } from "../../convex-hull/physical-hull/buildPhysicalHullFaces";
import { identity } from "../../rotation/quaternion/identity";
import { subtract } from "../../vectors/vector3/subtract";

/** Open a group of hull constructors sharing one identity rotation. */
export function createPhysicalHullShapeFactory(): AutoMovieEnginePhysicalHull.IShapeFactory {
  const rotation: IAutoMovieQuaternion = identity();
  return {
    rotation,
    offset(
      a: () => IAutoMovieVector3,
      b: () => IAutoMovieVector3,
    ): IAutoMovieVector3 {
      return subtract(a(), b());
    },
    shape(
      id: string,
      material: string,
      position: IAutoMovieVector3,
      points: IAutoMovieVector3[],
      hull?: IAutoMoviePhysicalHullFaces.IHull,
    ): IAutoMoviePhysicalShape {
      const built: IAutoMoviePhysicalHullFaces.IHull =
        hull ?? buildPhysicalHullFaces(points);
      const record: IAutoMoviePhysicalShape & {
        readonly [PHYSICAL_HULL_SOURCE_POINTS]?: readonly IAutoMovieVector3[];
      } = {
        id,
        material,
        transform: { position, rotation },
        kind: "hull",
        points,
        hull: built,
        [PHYSICAL_HULL_SOURCE_POINTS]: points,
      };
      return record;
    },
  };
}
