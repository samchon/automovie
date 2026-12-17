import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { IArchetypeMassArithmeticNormalizationResult } from "./IArchetypeMassArithmeticNormalizationResult";
import type { IMassLocal } from "./IMassLocal";
import { localMassArchetype } from "./localMassArchetype";
import { massArchetypeMassRecord } from "./massArchetypeMassRecord";
import { normalizationArchetypeMassArithmetic } from "./normalizationArchetypeMassArithmetic";
import { ratioArchetypeMassArithmetic } from "./ratioArchetypeMassArithmetic";
import { weightOfMass } from "./weightOfMass";

/**
 * Each part's own mass under a total mass, by the same weights `of` shares it
 * by.
 */
export function partsMassArchetype(
  parts: readonly IAutoMovieModelPart[],
  mass: number,
  density: Readonly<Record<string, number>> = {},
  shares: Readonly<Record<string, number>> = {},
  cells: AutoMovieArchetypeConvexCell.Table = new Map(),
): Record<string, number> {
  massArchetypeMassRecord(mass);
  let solids: number = 0;
  const weights: [string, number][] = parts.map(
    (part: IAutoMovieModelPart): [string, number] => {
      const solid: IMassLocal | null = localMassArchetype(part, cells);
      if (solid !== null) solids++;
      return [
        part.id,
        solid === null
          ? 0
          : weightOfMass(part.id, solid.volume, density, shares),
      ];
    },
  );
  if (solids !== 0) {
    const normalized: IArchetypeMassArithmeticNormalizationResult =
      normalizationArchetypeMassArithmetic(
        weights.map(([, value]: [string, number]): number => value),
      );
    for (const entry of weights)
      entry[1] = ratioArchetypeMassArithmetic(
        mass,
        entry[1],
        normalized.scale,
        normalized.total,
      );
  }
  return Object.fromEntries(weights);
}
