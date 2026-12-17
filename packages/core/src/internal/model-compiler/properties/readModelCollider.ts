import type {
  IAutoMovieCompiledModel,
  IAutoMovieGeometry,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../../convex-hull/physical-hull/buildPhysicalHullFaces";
import { radialPrimitiveCorners } from "../../primitive-tessellation/radialPrimitiveCorners";

/** A hull's corners and faces. */
export interface IModelHull {
  readonly points: readonly IAutoMovieVector3[];
  readonly hull: IAutoMoviePhysicalHullFaces.IHull;
}

/** A solid's collider in its own frame, without a placement or a material. */
export type ModelCollider =
  | { kind: "box"; halfExtents: IAutoMovieVector3 }
  | { kind: "sphere"; radius: number }
  | { kind: "capsule"; radius: number; halfLength: number }
  | ({ kind: "hull" } & IModelHull);

/**
 * The collider of one solid, or `null` for a plane or a drawn surface.
 *
 * A cylinder or cone is the hull of its drawn corners, as
 * `EditorColliderComponent::UpdateCylinderCookedMesh` of O3DE `91a8255`
 * (`Gems/PhysX/Core/Code/Source/EditorColliderComponent.cpp`) cooks the rims'
 * points of one.
 *
 * @param cell The solid's cell, unless it is a primitive.
 * @param hulls Shares equal hulls among the solids read together.
 */
export function readModelCollider(
  geometry: IAutoMovieGeometry,
  cell: IAutoMovieCompiledModel.ICell | null,
  hulls: Map<string, IModelHull>,
): ModelCollider | null {
  if (cell !== null)
    return { kind: "hull", points: cell.points, hull: cell.hull };
  if (geometry.type !== "primitive") return null;
  const shape: IAutoMoviePrimitiveShape = geometry.shape;
  switch (shape.type) {
    case "box":
      return {
        kind: "box",
        halfExtents: {
          x: shape.width / 2,
          y: shape.height / 2,
          z: shape.depth / 2,
        },
      };
    case "sphere":
      return { kind: "sphere", radius: shape.radius };
    case "capsule":
      return {
        kind: "capsule",
        radius: shape.radius,
        halfLength: shape.height / 2,
      };
    case "cylinder":
    case "cone":
      return { kind: "hull", ...hullRims(shape, hulls) };
    case "plane":
      return null;
  }
}

/** The hull of a cylinder's or cone's drawn corners. */
function hullRims(
  shape: Extract<IAutoMoviePrimitiveShape, { type: "cylinder" | "cone" }>,
  hulls: Map<string, IModelHull>,
): IModelHull {
  const key: string = `${shape.type}:${shape.radius}:${shape.height}`;
  const known: IModelHull | undefined = hulls.get(key);
  if (known !== undefined) return known;
  const points: IAutoMovieVector3[] = radialPrimitiveCorners(shape);
  const made: IModelHull = {
    points,
    hull: buildPhysicalHullFaces(
      points.map((point: IAutoMovieVector3): IAutoMovieVector3 => ({
        ...point,
      })),
    ),
  };
  hulls.set(key, made);
  return made;
}
