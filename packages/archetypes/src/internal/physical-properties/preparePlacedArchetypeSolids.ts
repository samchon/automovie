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
import { principalArchetypeAxes } from "./principalArchetypeAxes";
import { weightOfMass } from "./weightOfMass";

/**
 * Place each solid before normalizing against the whole model. Only private,
 * immutable transforms may defer the basis. Read live rotations immediately.
 */
export function preparePlacedArchetypeSolids(
  parts: readonly IAutoMovieModelPart[],
  density: Readonly<Record<string, number>>,
  shares: Readonly<Record<string, number>>,
  cells: AutoMovieArchetypeConvexCell.Table,
  entries?: [string, number][],
  deferAxes: boolean = false,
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
      rotation: deferAxes && (principalRotation.w !== 1 || principalRotation.x !== 0 ||
        principalRotation.y !== 0 || principalRotation.z !== 0) ? principalRotation : undefined,
      axes: deferAxes ? undefined : principalArchetypeAxes(principalRotation),
      unit: solid.unit,
    });
  }
  return solids;
}
