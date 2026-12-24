import type {
  AutoMovieModelMaterial,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePhysicalShapeBounds } from "../physical-bounds/preparePhysicalShapeBounds";
import { materialId } from "../physical-material/materialId";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";

/** A solid placed in the world, naming its material by identifier. */
export function environmentShape(
  entryId: string, partId: string, index: number, parent: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape, anchored: boolean, material: AutoMovieModelMaterial | null,
): IAutoMovieEnvironmentCollisionShape {
  return {
    id: JSON.stringify([entryId, partId, index]),
    entryId,
    partId,
    anchored,
    material: material === null ? null : materialId(material),
    frame: prepareCompose(parent)(shape.transform),
    bounds: preparePhysicalShapeBounds(shape)(parent),
    geometry: shape.kind === "box"
      ? { kind: "box", halfExtents: shape.halfExtents }
      : shape.kind === "sphere"
        ? { kind: "sphere", radius: shape.radius }
        : shape.kind === "capsule"
          ? {
              kind: "capsule",
              radius: shape.radius,
              halfLength: shape.halfLength,
            }
          : { kind: "hull", points: shape.points },
  };
}
