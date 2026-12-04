import { AutoMovieEnginePhysicalHullFaces } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMoviePrimitiveShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";

/*
 * Primitive or declared convex-cell colliders in the model's space, using the
 * engine's contact-query vocabulary.
 *
 * A hand closes its fingers on these and a grasp reads a grip's width from
 * them, so each collider is the part's own solid, never a padded one: a box is
 * a box, a sphere a sphere, a capsule a capsule. A cylinder at least four radii
 * long becomes a capsule inside it, its round ends ending where the cylinder
 * ends, which keeps the width across it exact and costs the queries least; a
 * shorter cylinder and a cone become the convex hull of a ring of `SIDES`
 * points on each rim, exact along the part's own X and Z and inside the true
 * circle by less than 4 % of the radius between them. A plane has no solid and
 * gives none. A declared cell uses its exact local generating points under the
 * visible part's current rigid transform; separate wall cells preserve
 * cavities. An arbitrary mesh or atlas still has no inferred collider.
 */
export namespace ArchetypeShapes {
  /*
   * The contact material every archetype collider cites, which the consumer's
   * profile supplies.
   */
  export const MATERIAL: string = "archetype";

  /*
   * How many points lie on each rim of a hulled cylinder or cone.
   */
  export const SIDES: number = 12;

  /** Resolve the current part solids, then read owned output records. */
  export type Reader = (
    posed: readonly IAutoMovieModelPart[],
    source: readonly IAutoMovieModelPart[],
    hasSpans?: boolean,
  ) => () => IAutoMoviePhysicalShape[];

  /**
   * Prepare each fixed part's local solid in part order. A span or replacement
   * that supplies different geometry is read at its actual dimensions.
   */
  export function prepare(
    parts: readonly IAutoMovieModelPart[],
    cells?: AutoMovieArchetypeConvexCell.Table,
  ): Reader {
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
        const solids = original
          ? prepared
          : (resolved ??= posed.map((part, index) => {
              const fixed = prepared[index];
              return fixed?.id === part.id && fixed.geometry === part.geometry
                ? fixed
                : prepareSolid(part);
            }));
        const result: IAutoMoviePhysicalShape[] = [];
        for (const [index, part] of posed.entries()) {
          const fixed = solids[index];
          const read =
            fixed?.id === part.id && fixed.geometry === part.geometry
              ? fixed.read
              : prepareSolid(part).read;
          const shape: IAutoMoviePhysicalShape | undefined = read(part);
          if (shape !== undefined) result.push(shape);
        }
        return result;
      };
    };
  }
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
        return { ...shape, points: shape.points.map((point) => ({ ...point })) };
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
    material: ArchetypeShapes.MATERIAL,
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
    return hull(cell.points.map((point) => ({ ...point })));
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

/*
 * The points of a circle about the local Y axis.
 * Parameter radius: The circle's radius, metres.
 * Parameter y: Its height on the local Y axis, metres.
 * Returns: `ArchetypeShapes.SIDES` points, the first on `+X`.
 */
function ring(radius: number, y: number): IAutoMovieVector3[] {
  return Array.from(
    { length: ArchetypeShapes.SIDES },
    (_: unknown, k: number): IAutoMovieVector3 => {
      const angle: number = (2 * Math.PI * k) / ArchetypeShapes.SIDES;
      return { x: radius * Math.cos(angle), y, z: radius * Math.sin(angle) };
    },
  );
}
