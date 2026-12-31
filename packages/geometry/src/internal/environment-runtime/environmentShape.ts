import type {
  AutoMovieModelMaterial,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieModelSubstance,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePhysicalShapeBoundsFromFrame } from "../physical-bounds/preparePhysicalShapeBoundsFromFrame";
import { materialRecord } from "../physical-material/materialRecord";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";

/** A solid placed in the world with the record of its material, by the `substances` of its model. */
export function environmentShape(
  entryId: string, partId: string, index: number, parent: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape, anchored: boolean, material: AutoMovieModelMaterial | null,
  substances?: Readonly<Record<string, IAutoMovieModelSubstance>>,
  measure: ReturnType<typeof preparePhysicalShapeBoundsFromFrame> = preparePhysicalShapeBoundsFromFrame(shape),
): IAutoMovieEnvironmentCollisionShape {
  const frame: IAutoMovieRigidTransform = prepareCompose(parent)(shape.transform);
  return {
    id: JSON.stringify([entryId, partId, index]),
    entryId,
    partId,
    anchored,
    material: material === null ? null : materialRecord(material, substances),
    frame,
    bounds: measure(frame.position, frame.rotation),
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
          : {
              kind: "hull",
              points: shape.points,
              ...(shape.affineCapsule ? { affineCapsule: shape.affineCapsule } : {}),
            },
  };
}
