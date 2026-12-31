import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicalHull } from "../../../physics/collision/AutoMovieGeometryPhysicalHull";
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
      // Keep the public points live and build faces on a separate snapshot.
      let faces = hull;
      let snapshot = hull === undefined ? undefined : points.map(copyPoint);
      Object.defineProperty(record, "hull", {
        enumerable: true,
        configurable: true,
        get(): IAutoMoviePhysicalHullFaces.IHull | undefined {
          const current = record.points;
          const next = readPoints(current, snapshot);
          if (next !== snapshot) {
            faces = buildPhysicalHullFaces(next);
            snapshot = next;
          }
          return faces;
        },
        set(value: IAutoMoviePhysicalHullFaces.IHull | undefined): void {
          const next = record.points.map(copyPoint);
          faces = value;
          snapshot = next;
        },
      });
      return record;
    },
  };
}

function copyPoint({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  return { x, y, z };
}

/** Read each coordinate once. Copy only on the first difference. */
function readPoints(
  points: readonly IAutoMovieVector3[],
  prior: IAutoMovieVector3[] | undefined,
): IAutoMovieVector3[] {
  if (prior === undefined || points.length !== prior.length) return points.map(copyPoint);
  for (let i = 0; i < points.length; ++i) {
    const { x, y, z } = points[i]!;
    const old = prior[i]!;
    if (Object.is(x, old.x) && Object.is(y, old.y) && Object.is(z, old.z)) continue;
    const next: IAutoMovieVector3[] = [];
    for (let j = 0; j < i; ++j) next.push(copyPoint(prior[j]!));
    next.push({ x, y, z });
    for (++i; i < points.length; ++i) next.push(copyPoint(points[i]!));
    return next;
  }
  return prior;
}
