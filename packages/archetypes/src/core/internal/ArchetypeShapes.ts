import { AutoMovieEnginePhysicalHullFaces } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMoviePrimitiveShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../AutoMovieArchetypeConvexCell";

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

  /*
   * The colliders of parts.
   * Parameter parts: The model's parts at their current transforms, with unit
   * scale.
   * Parameter cells: Explicit convex cells bound to their visible parts; omitted
   * for primitives.
   * Returns: One collider per supported solid part, preserving its id.
   */
  export function of(
    parts: readonly IAutoMovieModelPart[],
    cells: AutoMovieArchetypeConvexCell.Table = new Map(),
  ): IAutoMoviePhysicalShape[] {
    const shapes: IAutoMoviePhysicalShape[] = [];
    for (const part of parts) {
      const base: IOfBase = {
        id: part.id,
        material: MATERIAL,
        transform: {
          position: part.transform?.translation ?? { x: 0, y: 0, z: 0 },
          rotation: part.transform?.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
        },
      };
      const cell: AutoMovieArchetypeConvexCell.ICell | undefined = cells.get(
        part.id,
      );
      if (cell !== undefined) {
        if (part.geometry !== cell.geometry)
          throw new Error(
            `Convex cell ${part.id} no longer matches its visible geometry`,
          );
        const points: IAutoMovieVector3[] = cell.points.map(
          (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point }),
        );
        shapes.push({
          ...base,
          kind: "hull",
          points,
          hull: hullOf(cell, points),
        });
        continue;
      }
      if (part.geometry.type !== "primitive") continue;
      const shape: IAutoMoviePrimitiveShape = part.geometry.shape;
      switch (shape.type) {
        case "box":
          shapes.push({
            ...base,
            kind: "box",
            halfExtents: {
              x: shape.width / 2,
              y: shape.height / 2,
              z: shape.depth / 2,
            },
          });
          break;
        case "sphere":
          shapes.push({ ...base, kind: "sphere", radius: shape.radius });
          break;
        case "capsule":
          shapes.push({
            ...base,
            kind: "capsule",
            radius: shape.radius,
            halfLength: shape.height / 2,
          });
          break;
        case "cylinder":
          if (shape.height >= 4 * shape.radius)
            shapes.push({
              ...base,
              kind: "capsule",
              radius: shape.radius,
              halfLength: shape.height / 2 - shape.radius,
            });
          else {
            const points: IAutoMovieVector3[] = [
              ...ring(shape.radius, shape.height / 2),
              ...ring(shape.radius, -shape.height / 2),
            ];
            shapes.push({
              ...base,
              kind: "hull",
              points,
              hull: hullOf(shape, points),
            });
          }
          break;
        case "cone": {
          const points: IAutoMovieVector3[] = [
            ...ring(shape.radius, shape.height / 2),
            { x: 0, y: -shape.height / 2, z: 0 },
          ];
          shapes.push({
            ...base,
            kind: "hull",
            points,
            hull: hullOf(shape, points),
          });
          break;
        }
        case "plane":
          break;
      }
    }
    return shapes;
  }

  /* The fields every collider shares, whatever its shape. */
  interface IOfBase {
    /* The part's id, which the collider keeps. */
    id: string;

    /* The contact material, always `MATERIAL`. */
    material: string;

    /* The part's current position and rotation in the model's space. */
    transform: IAutoMovieRigidTransform;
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

/*
 * The faces of a hulled collider's local points, built once for the record
 * that fixes them (a convex cell, or a cylinder's or cone's primitive) and
 * shared by every collider read from it: a mounted motion reads a model's
 * colliders at every snapshot, and the points, hence the faces, never change
 * with the part's transform. Jolt's `ShapeSettings::Create` keeps the shape it
 * built for a settings record the same way (`mCachedResult`; JoltPhysics
 * 7f019b7, Jolt/Physics/Collision/Shape/ConvexHullShape.cpp:37). The keys are
 * weak, so a hull lives no longer than its record.
 * Parameter key: The record the points are read from.
 * Parameter points: Its local points.
 * Returns: The hull.
 */
function hullOf(
  key: object,
  points: readonly IAutoMovieVector3[],
): IAutoMoviePhysicalHullFaces.IHull {
  let hull: IAutoMoviePhysicalHullFaces.IHull | undefined = HULLS.get(key);
  if (hull === undefined)
    HULLS.set(key, (hull = AutoMovieEnginePhysicalHullFaces.build(points)));
  return hull;
}

/*
 * The hulls built so far, by the record their points are read from.
 */
const HULLS: WeakMap<object, IAutoMoviePhysicalHullFaces.IHull> = new WeakMap();
