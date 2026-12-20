import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicalHull } from "../../../physics/collision/AutoMovieGeometryPhysicalHull";
import { PHYSICAL_HULL_SOURCE_POINTS } from "../../convex-hull/physical-hull/PHYSICAL_HULL_SOURCE_POINTS";
import { buildPhysicalHullFaces } from "../../convex-hull/physical-hull/buildPhysicalHullFaces";
import { identity } from "../../rotation/quaternion/identity";
import { subtract } from "../../vectors/vector3/subtract";

/** Open a group of hull constructors sharing one identity rotation. */
export function createPhysicalHullShapeFactory(): AutoMovieGeometryPhysicalHull.IShapeFactory {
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
      const record: IAutoMoviePhysicalShape = {
        id,
        material,
        transform: { position, rotation },
        kind: "hull",
        points,
        ...(hull === undefined ? {} : { hull }),
      };
      // Build derived hull faces lazily on first read of this shape instance
      // so callers that only read geometry/bounds or discard `hull` skip it.
      if (hull === undefined) {
        Object.defineProperty(record, "hull", {
          enumerable: true,
          configurable: true,
          get(): IAutoMoviePhysicalHullFaces.IHull {
            const built: IAutoMoviePhysicalHullFaces.IHull =
              buildPhysicalHullFaces(points);
            Object.defineProperty(record, "hull", {
              value: built,
              enumerable: true,
              writable: true,
              configurable: true,
            });
            return built;
          },
          set(value: IAutoMoviePhysicalHullFaces.IHull | undefined): void {
            Object.defineProperty(record, "hull", {
              value,
              enumerable: true,
              writable: true,
              configurable: true,
            });
          },
        });
      }
      Object.defineProperty(record, PHYSICAL_HULL_SOURCE_POINTS, {
        value: points,
      });
      return record;
    },
  };
}
