import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { IMassLocal } from "./IMassLocal";
import type { IPlacedArchetypeSolid } from "./IPlacedArchetypeSolid";
import { localMassArchetype } from "./localMassArchetype";
import { weightOfMass } from "./weightOfMass";

/** Place each solid once before normalizing its share against the complete model. */
export function preparePlacedArchetypeSolids(
  parts: readonly IAutoMovieModelPart[],
  density: Readonly<Record<string, number>>,
  shares: Readonly<Record<string, number>>,
  cells: AutoMovieArchetypeConvexCell.Table,
  entries?: [string, number][],
): IPlacedArchetypeSolid[] {
  const solids: IPlacedArchetypeSolid[] = [];
  for (const part of parts) {
    const solid: IMassLocal | null = localMassArchetype(part, cells);
    if (solid === null) {
      entries?.push([part.id, 0]);
      continue;
    }
    const share: number = weightOfMass(part.id, solid.volume, density, shares);
    let entry: [string, number] | undefined;
    if (entries !== undefined) {
      entry = [part.id, 0];
      entries.push(entry);
    }
    const rotation: IAutoMovieQuaternion = part.transform?.rotation ?? {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    };
    const origin: IAutoMovieVector3 = part.transform?.translation ?? {
      x: 0,
      y: 0,
      z: 0,
    };
    const principalRotation: IAutoMovieQuaternion =
      solid.inertiaRotation === undefined
        ? rotation
        : AutoMovieCoreQuaternion.multiply(rotation, solid.inertiaRotation);
    const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      origin,
      AutoMovieCoreQuaternion.rotateVector(rotation, solid.centroid),
    );
    solids.push({
      share,
      entry,
      centre,
      axes: [
        AutoMovieCoreQuaternion.rotateVector(principalRotation, {
          x: 1,
          y: 0,
          z: 0,
        }),
        AutoMovieCoreQuaternion.rotateVector(principalRotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
        AutoMovieCoreQuaternion.rotateVector(principalRotation, {
          x: 0,
          y: 0,
          z: 1,
        }),
      ],
      unit: solid.unit,
    });
  }
  return solids;
}
