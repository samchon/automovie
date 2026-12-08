import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { IArchetypeMassArithmeticNormalizationResult } from "./IArchetypeMassArithmeticNormalizationResult";
import type { IMassLocal } from "./IMassLocal";
import type { IResolvedArchetypeMasses } from "./IResolvedArchetypeMasses";
import { MASS_AXES } from "./MASS_AXES";
import type { MassAxis } from "./MassAxis";
import { contributionsMass } from "./contributionsMass";
import { finishArchetypeMassRecord } from "./finishArchetypeMassRecord";
import { localMassArchetype } from "./localMassArchetype";
import { massArchetypeMassRecord } from "./massArchetypeMassRecord";
import { normalizationArchetypeMassArithmetic } from "./normalizationArchetypeMassArithmetic";
import { ratioArchetypeMassArithmetic } from "./ratioArchetypeMassArithmetic";
import { sumArchetypeMassArithmetic } from "./sumArchetypeMassArithmetic";
import { vectorMeanArchetypeMassArithmetic } from "./vectorMeanArchetypeMassArithmetic";
import { weightOfMass } from "./weightOfMass";
import { weightedProductArchetypeMassArithmetic } from "./weightedProductArchetypeMassArithmetic";

/**
 * Resolve both whole-model mass properties (`ofMassArchetype`) and per-part
 * masses (`partsMassArchetype`) in a single pass over `parts`, evaluating each
 * part's local volume/inertia, weight share and normalization once.
 */
export function resolveArchetypeMasses(
  parts: readonly IAutoMovieModelPart[],
  mass: number,
  density: Readonly<Record<string, number>> = {},
  shares: Readonly<Record<string, number>> = {},
  cells: AutoMovieArchetypeConvexCell.Table = new Map(),
): IResolvedArchetypeMasses {
  massArchetypeMassRecord(mass);
  const solids: IResolvedSolid[] = [];
  const solidWeights: number[] = [];
  const solidCentres: IAutoMovieVector3[] = [];
  const partWeights: [string, number][] = new Array<[string, number]>(
    parts.length,
  );
  for (let i: number = 0; i < parts.length; ++i) {
    const part: IAutoMovieModelPart = parts[i]!;
    const solid: IMassLocal | null = localMassArchetype(part, cells);
    if (solid === null) {
      partWeights[i] = [part.id, 0];
      continue;
    }
    const share: number = weightOfMass(part.id, solid.volume, density, shares);
    partWeights[i] = [part.id, share];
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
        : AutoMovieEngineQuaternion.multiply(rotation, solid.inertiaRotation);
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      origin,
      AutoMovieEngineQuaternion.rotateVector(rotation, solid.centroid),
    );
    solids.push({
      share,
      centre,
      axes: [
        AutoMovieEngineQuaternion.rotateVector(principalRotation, {
          x: 1,
          y: 0,
          z: 0,
        }),
        AutoMovieEngineQuaternion.rotateVector(principalRotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
        AutoMovieEngineQuaternion.rotateVector(principalRotation, {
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
  const tensor: Record<keyof AutoMovieArchetypeMass.IInertia, number[]> =
    contributionsMass();
  for (const solid of solids) {
    if (solid.share === 0) continue;
    const product: (a: number, b?: number, c?: number) => number =
      weightedProductArchetypeMassArithmetic(
        mass,
        solid.share,
        normalized.scale,
        normalized.total,
      );
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      solid.centre,
      centre,
    );
    const principal: readonly number[] = [
      solid.unit.x,
      solid.unit.y,
      solid.unit.z,
    ];
    function entry(a: MassAxis, b: MassAxis): number {
      const terms: number[] = principal.map(
        (value: number, k: number): number =>
          product(value, solid.axes[k]![a], solid.axes[k]![b]),
      );
      if (a === b) {
        for (const axis of MASS_AXES)
          if (axis !== a) terms.push(product(d[axis], d[axis]));
      } else terms.push(product(-d[a], d[b]));
      return sumArchetypeMassArithmetic(terms);
    }
    tensor.xx.push(entry("x", "x"));
    tensor.yy.push(entry("y", "y"));
    tensor.zz.push(entry("z", "z"));
    tensor.xy.push(entry("x", "y"));
    tensor.xz.push(entry("x", "z"));
    tensor.yz.push(entry("y", "z"));
  }
  const properties: AutoMovieArchetypeMass.IProperties =
    finishArchetypeMassRecord(mass, centre, tensor);
  const masses: Record<string, number> = {};
  for (let i: number = 0; i < partWeights.length; ++i) {
    const [id, w] = partWeights[i]!;
    masses[id] = ratioArchetypeMassArithmetic(
      mass,
      w,
      normalized.scale,
      normalized.total,
    );
  }
  return { properties, masses };
}

/** A solid part's share, world centroid, principal axes and unit-mass moments. */
interface IResolvedSolid {
  share: number;
  centre: IAutoMovieVector3;
  axes: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  unit: IAutoMovieVector3;
}
