import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { normalizationArchetypeMassArithmetic } from "./normalizationArchetypeMassArithmetic";
import { sumArchetypeMassArithmetic } from "./sumArchetypeMassArithmetic";
import { vectorMeanArchetypeMassArithmetic } from "./vectorMeanArchetypeMassArithmetic";
import { weightedProductArchetypeMassArithmetic } from "./weightedProductArchetypeMassArithmetic";
import { localMassArchetype } from "./localMassArchetype";
import { finishArchetypeMassRecord } from "./finishArchetypeMassRecord";
import { massArchetypeMassRecord } from "./massArchetypeMassRecord";
import { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";

import type { IMassLocal } from "./IMassLocal";
import { weightOfMass } from "./weightOfMass";
import { contributionsMass } from "./contributionsMass";
import type { MassAxis } from "./MassAxis";
import { MASS_AXES } from "./MASS_AXES";

/** The mass properties of parts under a total mass. */
export function ofMassArchetype(
  parts: readonly IAutoMovieModelPart[],
  mass: number,
  density: Readonly<Record<string, number>> = {},
  shares: Readonly<Record<string, number>> = {},
  cells: AutoMovieArchetypeConvexCell.Table = new Map(),
): AutoMovieArchetypeMass.IProperties {
  massArchetypeMassRecord(mass);
  // Each part's weight share, centroid in the model and central inertia per unit mass in its own axes.
  const solids: ISolid[] = [];
  for (const part of parts) {
    const solid: IMassLocal | null = localMassArchetype(part, cells);
    if (solid === null) continue;
    const share: number = weightOfMass(part.id, solid.volume, density, shares);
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
    solids.push({
      share,
      centre: AutoMovieEngineVector3.add(
        origin,
        AutoMovieEngineQuaternion.rotateVector(rotation, solid.centroid),
      ),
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
  }
  const weights: number[] = solids.map(
    (solid: ISolid): number => solid.share,
  );
  const normalized: IOfNormalized =
    normalizationArchetypeMassArithmetic(weights);
  const centre: IAutoMovieVector3 = vectorMeanArchetypeMassArithmetic(
    solids.map((solid: ISolid): IAutoMovieVector3 => solid.centre),
    weights,
  );

  // I = sum of R diag(i) R^T m + m (|d|^2 E - d d^T), d from the common centre.
  const tensor: Record<keyof AutoMovieArchetypeMass.IInertia, number[]> = contributionsMass();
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
  return finishArchetypeMassRecord(mass, centre, tensor);
}

/** The solids' weights, normalized before they are summed. */
interface IOfNormalized {
  /** The largest weight, which every weight is divided by. */
  scale: number;

  /** The sum of each weight divided by `scale`, dimensionless. */
  total: number;
}

/**
 * A part as a solid in the model: its weight share, centre, axes and central
 * inertia per unit mass.
 */
interface ISolid {
  /**
   * Volume times relative density.
   */
  share: number;

  /**
   * Centroid in the model's space, metres.
   */
  centre: IAutoMovieVector3;

  /**
   * The primitive's X, Y and Z axes in the model's space.
   */
  axes: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

  /**
   * Central moments about those axes per unit mass, square metres.
   */
  unit: IAutoMovieVector3;
}
