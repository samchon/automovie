import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../../convex-hull/physical-hull/buildPhysicalHullFaces";

/** The contact material every collider of a model cites. */
const MATERIAL: string = "archetype";

/** Points on each rim of a hulled cylinder or cone. */
const SIDES: number = 12;

/** A hull's corners and faces. */
interface IHull {
  readonly points: readonly IAutoMovieVector3[];
  readonly hull: IAutoMoviePhysicalHullFaces.IHull;
}

/** A part's collider without its placement. */
type LocalShape =
  | { kind: "box"; halfExtents: IAutoMovieVector3 }
  | { kind: "sphere"; radius: number }
  | { kind: "capsule"; radius: number; halfLength: number }
  | ({ kind: "hull" } & IHull);

/** A part's geometry and the collider read from it. */
interface IPrepared {
  readonly geometry: IAutoMovieModelPart["geometry"];
  readonly shape: LocalShape | null;
}

/**
 * Prepare a model's colliders, one for each solid part.
 *
 * A collider is the part's own solid: a box, a sphere, a capsule or a declared
 * cell. A cylinder at least four radii long is the capsule that ends where it
 * ends. A shorter one and a cone are the hull of their rims' points, at equal
 * angles as `Cylinder::to_trimesh` of Parry `b3c3584ce9`
 * (`src/transformation/to_trimesh/cylinder_to_trimesh.rs`) lays them. A plane
 * and a drawn surface have none.
 *
 * @param model The model at rest; its colliders are computed at the first read.
 * @returns A reader of the colliders of the model's parts at a pose. A part
 *   whose geometry is not the one at rest is read at its own size.
 */
export function prepareModelShapes(
  model: Pick<IAutoMovieCompiledModel, "properties" | "parts" | "cells">,
): (parts: readonly IAutoMovieModelPart[]) => IAutoMoviePhysicalShape[] {
  if (model.properties === null) return (): IAutoMoviePhysicalShape[] => [];
  const hulls: Map<string, IHull> = new Map();
  let rest: Map<string, IPrepared> | null = null;
  function prepare(part: IAutoMovieModelPart): IPrepared {
    return {
      geometry: part.geometry,
      shape: readShape(part, model.cells.get(part.id), hulls),
    };
  }
  return (
    parts: readonly IAutoMovieModelPart[],
  ): IAutoMoviePhysicalShape[] => {
    rest ??= new Map(
      model.parts.map((part: IAutoMovieModelPart): [string, IPrepared] => [
        part.id,
        prepare(part),
      ]),
    );
    const shapes: IAutoMoviePhysicalShape[] = [];
    for (const part of parts) {
      const known: IPrepared | undefined = rest.get(part.id);
      const { shape }: IPrepared =
        known?.geometry === part.geometry ? known : prepare(part);
      if (shape !== null) shapes.push(placeShape(part, shape));
    }
    return shapes;
  };
}

/** A fresh collider, so that a caller may edit it. */
function placeShape(
  part: IAutoMovieModelPart,
  shape: LocalShape,
): IAutoMoviePhysicalShape {
  const base: IAutoMoviePhysicalShape.IBase = {
    id: part.id,
    material: MATERIAL,
    transform: {
      position: { ...(part.transform?.translation ?? { x: 0, y: 0, z: 0 }) },
      rotation: {
        ...(part.transform?.rotation ?? { x: 0, y: 0, z: 0, w: 1 }),
      },
    },
  };
  switch (shape.kind) {
    case "box":
      return { ...base, ...shape, halfExtents: { ...shape.halfExtents } };
    case "hull":
      return {
        ...base,
        ...shape,
        points: shape.points.map(
          (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point }),
        ),
      };
    default:
      return { ...base, ...shape };
  }
}

function readShape(
  part: IAutoMovieModelPart,
  cell: IAutoMovieCompiledModel.ICell | undefined,
  hulls: Map<string, IHull>,
): LocalShape | null {
  if (cell !== undefined) {
    if (part.geometry !== cell.geometry)
      throw new Error(
        `convex cell "${part.id}" no longer matches its visible geometry`,
      );
    return { kind: "hull", points: cell.points, hull: cell.hull };
  }
  if (part.geometry.type !== "primitive") return null;
  const shape: IAutoMoviePrimitiveShape = part.geometry.shape;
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
      return shape.height >= 4 * shape.radius
        ? {
            kind: "capsule",
            radius: shape.radius,
            halfLength: shape.height / 2 - shape.radius,
          }
        : { kind: "hull", ...hullRims(shape, hulls) };
    case "cone":
      return { kind: "hull", ...hullRims(shape, hulls) };
    case "plane":
      return null;
  }
}

/** The hull of a cylinder's two rims, or of a cone's rim and tip. */
function hullRims(
  shape: Extract<IAutoMoviePrimitiveShape, { type: "cylinder" | "cone" }>,
  hulls: Map<string, IHull>,
): IHull {
  const key: string = `${shape.type}:${shape.radius}:${shape.height}`;
  const known: IHull | undefined = hulls.get(key);
  if (known !== undefined) return known;
  function rim(y: number): IAutoMovieVector3[] {
    return Array.from(
      { length: SIDES },
      (_: unknown, k: number): IAutoMovieVector3 => {
        const angle: number = (2 * Math.PI * k) / SIDES;
        return {
          x: shape.radius * Math.cos(angle),
          y,
          z: shape.radius * Math.sin(angle),
        };
      },
    );
  }
  const half: number = shape.height / 2;
  const points: IAutoMovieVector3[] = [
    ...rim(half),
    ...(shape.type === "cone" ? [{ x: 0, y: -half, z: 0 }] : rim(-half)),
  ];
  const made: IHull = {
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
