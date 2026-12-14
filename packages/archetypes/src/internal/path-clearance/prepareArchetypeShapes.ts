import { AutoMovieEnginePhysicalHullFaces } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMoviePrimitiveShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { ARCHETYPE_SHAPES_MATERIAL } from "./ARCHETYPE_SHAPES_MATERIAL";
import { ARCHETYPE_SHAPES_SIDES } from "./ARCHETYPE_SHAPES_SIDES";
import type { ArchetypeShapesReader } from "./ArchetypeShapesReader";

/**
 * Prepare each fixed part's local solid in part order. A span or replacement
 * that supplies different geometry is read at its actual dimensions.
 */
export function prepareArchetypeShapes(
  parts: readonly IAutoMovieModelPart[],
  cells?: AutoMovieArchetypeConvexCell.Table,
): ArchetypeShapesReader {
  const prepareSolid = (part: IAutoMovieModelPart) => ({
    id: part.id,
    geometry: part.geometry,
    read: preparePart(part, cells?.get(part.id)),
  });
  let rest: ReturnType<typeof prepareSolid>[] | undefined;
  return (posed, source, hasSpans) => {
    const original: boolean = source === parts && !hasSpans;
    let resolved: ReturnType<typeof prepareSolid>[] | undefined;
    return () => {
      const prepared = (rest ??= parts.map(prepareSolid));
      const solids = original ? prepared : resolved;
      const result: IAutoMoviePhysicalShape[] = [];
      let replaced: ReturnType<typeof prepareSolid>[] | undefined;
      for (let index: number = 0; index < posed.length; ++index) {
        const part: IAutoMovieModelPart = posed[index]!;
        const fixed = (solids ?? prepared)[index];
        let read: PartReader;
        if (fixed !== undefined && fixed.id === part.id && fixed.geometry === part.geometry) {
          read = fixed.read;
        } else {
          const solid = prepareSolid(part);
          read = solid.read;
          if (!original && solids === undefined) {
            replaced ??= prepared.slice(0, posed.length);
            replaced[index] = solid;
          }
        }
        const shape: IAutoMoviePhysicalShape | undefined = read(part);
        if (shape !== undefined) result.push(shape);
      }
      if (replaced !== undefined) resolved = replaced;
      return result;
    };
  };
}

type PartReader = (
  part: IAutoMovieModelPart,
) => IAutoMoviePhysicalShape | undefined;

type LocalShape<S extends IAutoMoviePhysicalShape = IAutoMoviePhysicalShape> =
  S extends IAutoMoviePhysicalShape ? Omit<S, "transform"> : never;

function preparePart(
  part: IAutoMovieModelPart,
  cell: AutoMovieArchetypeConvexCell.ICell | undefined,
): PartReader {
  try {
    const local: LocalShape | undefined = localShape(part, cell);
    if (local === undefined) return () => undefined;
    const { id, material, ...geometry } = local;
    return (posed) => {
      const shape: IAutoMoviePhysicalShape = {
        id,
        material,
        transform: placement(posed),
        ...geometry,
      };
      if (shape.kind === "hull")
        return { ...shape, points: shape.points.slice() };
      if (shape.kind === "box")
        return { ...shape, halfExtents: { ...shape.halfExtents } };
      return shape;
    };
  } catch (error) {
    // Shape refusals still occur when shapes are read, in the posed part order.
    return () => {
      throw error;
    };
  }
}

function placement(part: IAutoMovieModelPart): IAutoMovieRigidTransform {
  return {
    position: part.transform?.translation ?? { x: 0, y: 0, z: 0 },
    rotation: part.transform?.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
  };
}

function localShape(
  part: IAutoMovieModelPart,
  cell: AutoMovieArchetypeConvexCell.ICell | undefined,
): LocalShape | undefined {
  const base = {
    id: part.id,
    material: ARCHETYPE_SHAPES_MATERIAL,
  };
  const hull = (points: IAutoMovieVector3[]): LocalShape => ({
    ...base,
    kind: "hull",
    points,
    hull: AutoMovieEnginePhysicalHullFaces.build(
      points.map((point) => ({ ...point })),
    ),
  });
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
      hull: cell.hull ?? AutoMovieEnginePhysicalHullFaces.build(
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
        : hull([
            ...ring(shape.radius, shape.height / 2),
            ...ring(shape.radius, -shape.height / 2),
          ]);
    case "cone":
      return hull([
        ...ring(shape.radius, shape.height / 2),
        { x: 0, y: -shape.height / 2, z: 0 },
      ]);
    case "plane":
      return undefined;
  }
}

/**
 * The points of a circle about the local Y axis.
 *
 * @param radius The circle's radius, metres.
 * @param y Its height on the local Y axis, metres.
 * @returns `ArchetypeShapes.SIDES` points, the first on `+X`.
 */
function ring(radius: number, y: number): IAutoMovieVector3[] {
  return Array.from(
    { length: ARCHETYPE_SHAPES_SIDES },
    (_: unknown, k: number): IAutoMovieVector3 => {
      const angle: number = (2 * Math.PI * k) / ARCHETYPE_SHAPES_SIDES;
      return { x: radius * Math.cos(angle), y, z: radius * Math.sin(angle) };
    },
  );
}
