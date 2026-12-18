import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelHull } from "./IModelHull";
import type { ModelCollider } from "./ModelCollider";
import { readModelCollider } from "./readModelCollider";

/** The contact material every collider of a model cites. */
const MATERIAL: string = "archetype";

/** A part's geometry and the collider read from it. */
interface IPrepared {
  readonly geometry: IAutoMovieModelPart["geometry"];
  readonly shape: ModelCollider | null;
}

/**
 * Prepare a model's colliders, one for each solid part.
 *
 * A collider is the part's own solid: a box, a sphere, a capsule, a declared
 * cell or the hull of a cylinder's or cone's drawn corners. A plane and a drawn
 * surface have none.
 *
 * @param model The model at rest; its colliders are computed at the first read.
 * @returns A reader of the colliders of the model's parts at a pose. A part
 *   whose geometry is not the one at rest is read at its own size.
 */
export function prepareModelShapes(
  model: Pick<IAutoMovieCompiledModel, "properties" | "parts" | "cells">,
): (parts: readonly IAutoMovieModelPart[]) => IAutoMoviePhysicalShape[] {
  if (model.properties === null) return (): IAutoMoviePhysicalShape[] => [];
  let rest: Map<string, IPrepared> | null = null;
  /** @param hulls Shares equal hulls among the parts read together. */
  function prepare(
    part: IAutoMovieModelPart,
    hulls: Map<string, IModelHull>,
  ): IPrepared {
    const cell: IAutoMovieCompiledModel.ICell | null =
      model.cells.get(part.id) ?? null;
    if (cell !== null && part.geometry !== cell.geometry)
      throw new Error(
        `convex cell "${part.id}" no longer matches its visible geometry`,
      );
    return {
      geometry: part.geometry,
      shape: readModelCollider(part.geometry, cell, hulls),
    };
  }
  return (
    parts: readonly IAutoMovieModelPart[],
  ): IAutoMoviePhysicalShape[] => {
    const hulls: Map<string, IModelHull> = new Map();
    rest ??= new Map(
      model.parts.map((part: IAutoMovieModelPart): [string, IPrepared] => [
        part.id,
        prepare(part, hulls),
      ]),
    );
    const shapes: IAutoMoviePhysicalShape[] = [];
    for (const part of parts) {
      const known: IPrepared | undefined = rest.get(part.id);
      const { shape }: IPrepared =
        known?.geometry === part.geometry ? known : prepare(part, hulls);
      if (shape !== null) shapes.push(placeShape(part, shape));
    }
    return shapes;
  };
}

/** A fresh collider, so that a caller may edit it. */
function placeShape(
  part: IAutoMovieModelPart,
  shape: ModelCollider,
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
    case "capsule":
    case "sphere":
    default:
      return { ...base, ...shape };
  }
}
