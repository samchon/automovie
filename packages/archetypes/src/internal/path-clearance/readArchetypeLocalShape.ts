import { AutoMovieCorePhysicalHullFaces } from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { ARCHETYPE_SHAPES_MATERIAL } from "./ARCHETYPE_SHAPES_MATERIAL";
import type { ArchetypeLocalShape } from "./ArchetypeLocalShape";
import type { IArchetypeCylinderRim } from "./IArchetypeCylinderRim";
import type { IArchetypeRoundHull } from "./IArchetypeRoundHull";
import { readArchetypeRoundHull } from "./readArchetypeRoundHull";

/** Bind the same geometry and local dimensions for placement and contact queries. */
export function readArchetypeLocalShape(
  part: Pick<IAutoMovieModelPart, "id" | "geometry">,
  cell: AutoMovieArchetypeConvexCell.ICell | undefined,
  pool?: Map<string, IArchetypeRoundHull>,
  rim?: IArchetypeCylinderRim,
): ArchetypeLocalShape | undefined {
  const base = {
    id: part.id,
    material: ARCHETYPE_SHAPES_MATERIAL,
  };
  if (cell !== undefined) {
    if (part.geometry !== cell.geometry)
      throw new Error(
        `Convex cell ${part.id} no longer matches its visible geometry`,
      );
    const points: IAutoMovieVector3[] = cell.points.map((point) => ({
      ...point,
    }));
    return {
      ...base,
      kind: "hull",
      points,
      hull: cell.hull ?? AutoMovieCorePhysicalHullFaces.build(
        points.map((point) => ({ ...point })),
      ),
    };
  }
  if (part.geometry.type !== "primitive") return undefined;
  const shape: IAutoMoviePrimitiveShape = part.geometry.shape;
  switch (shape.type) {
    case "box":
      return {
        ...base,
        kind: "box",
        halfExtents: {
          x: shape.width / 2,
          y: shape.height / 2,
          z: shape.depth / 2,
        },
      };
    case "sphere":
      return { ...base, kind: "sphere", radius: shape.radius };
    case "capsule":
      return {
        ...base,
        kind: "capsule",
        radius: shape.radius,
        halfLength: shape.height / 2,
      };
    case "cylinder":
      return shape.height >= 4 * shape.radius
        ? {
            ...base,
            kind: "capsule",
            radius: shape.radius,
            halfLength: shape.height / 2 - shape.radius,
          }
        : {
            ...base,
            kind: "hull",
            ...readArchetypeRoundHull(
              shape.radius, shape.height / 2, shape.radius, -shape.height / 2, pool, rim,
            ),
          };
    case "cone":
      return {
        ...base,
        kind: "hull",
        ...readArchetypeRoundHull(
          shape.radius, shape.height / 2, null, -shape.height / 2, pool,
        ),
      };
    case "plane":
      return undefined;
  }
}
