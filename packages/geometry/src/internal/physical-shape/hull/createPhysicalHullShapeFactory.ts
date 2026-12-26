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
      };
      // A prepared reader retains its faces. A new reader sees the current
      // point array, even if the previous faces came from the caller.
      let faces = hull;
      let source = hull === undefined ? undefined : points;
      Object.defineProperty(record, "hull", {
        enumerable: true,
        configurable: true,
        get(): IAutoMoviePhysicalHullFaces.IHull | undefined {
          const current = record.points;
          if (source !== current) {
            faces = buildPhysicalHullFaces(current);
            source = current;
          }
          return faces;
        },
        set(value: IAutoMoviePhysicalHullFaces.IHull | undefined): void {
          faces = value;
          source = record.points;
        },
      });
      Object.defineProperty(record, PHYSICAL_HULL_SOURCE_POINTS, {
        get: () => source,
      });
      return record;
    },
  };
}
