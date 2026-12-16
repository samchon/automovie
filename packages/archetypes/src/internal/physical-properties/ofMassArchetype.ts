import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { IArchetypeMassArithmeticNormalizationResult } from "./IArchetypeMassArithmeticNormalizationResult";
import type { IMassLocal } from "./IMassLocal";
import type { IPlacedArchetypeSolid } from "./IPlacedArchetypeSolid";
import { finishPlacedArchetypeMass } from "./finishPlacedArchetypeMass";
import { localMassArchetype } from "./localMassArchetype";
import { massArchetypeMassRecord } from "./massArchetypeMassRecord";
import { normalizationArchetypeMassArithmetic } from "./normalizationArchetypeMassArithmetic";
import { vectorMeanArchetypeMassArithmetic } from "./vectorMeanArchetypeMassArithmetic";
import { weightOfMass } from "./weightOfMass";

/**
 * Reduce placed solids to a mass, centre and inertia tensor in model space.
 *
 * @param parts Parts in the producer's order.
 * @param mass Total mass in kilograms.
 * @param density Relative density by part ID, defaulting to one.
 * @param shares Explicit weights which replace density times volume.
 * @param cells Convex cells bound to the visible geometry.
 * @param entries Optional empty scratch list for the builder. Consume its
 *   ordered ID and kilogram pairs only after successful reduction.
 * @returns The complete properties without requiring a per-part mass table.
 * @throws {Error} For invalid solids, weights or unrepresentable properties.
 */
export function ofMassArchetype(
  parts: readonly IAutoMovieModelPart[],
  mass: number,
  density: Readonly<Record<string, number>> = {},
  shares: Readonly<Record<string, number>> = {},
  cells: AutoMovieArchetypeConvexCell.Table = new Map(),
  entries?: [string, number][],
): AutoMovieArchetypeMass.IProperties {
  massArchetypeMassRecord(mass);
  const solids: IPlacedArchetypeSolid[] = [];
  const solidWeights: number[] = [];
  const solidCentres: IAutoMovieVector3[] = [];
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
    solidWeights.push(share);
    solidCentres.push(centre);
  }
  const normalized: IArchetypeMassArithmeticNormalizationResult =
    normalizationArchetypeMassArithmetic(solidWeights);
  const centre: IAutoMovieVector3 = vectorMeanArchetypeMassArithmetic(
    solidCentres,
    solidWeights,
  );
  return finishPlacedArchetypeMass(mass, solids, normalized, centre);
}
