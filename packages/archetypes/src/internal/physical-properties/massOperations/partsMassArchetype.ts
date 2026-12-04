import type { IAutoMovieModelPart } from "@automovie/interface";
import type { AutoMovieArchetypeConvexCell } from "../../../core/AutoMovieArchetypeConvexCell";
import * as ArchetypeMassArithmetic from "../ArchetypeMassArithmetic";
import { ArchetypeMassLocal } from "../ArchetypeMassLocal";
import * as ArchetypeMassRecord from "../ArchetypeMassRecord";

import type { ILocal } from "./ILocal";
import { weightOf } from "./weightOf";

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
  ArchetypeMassRecord.mass(mass);
  let solids: number = 0;
  const weights: [string, number][] = parts.map(
    (part: IAutoMovieModelPart): [string, number] => {
      const solid: ILocal | null = ArchetypeMassLocal(part, cells);
      if (solid !== null) solids++;
      return [
        part.id,
        solid === null ? 0 : weightOf(part.id, solid.volume, density, shares),
      ];
    },
  );
  if (solids === 0)
    return Object.fromEntries(
      weights.map(([id]: [string, number]): [string, number] => [id, 0]),
    );
  const normalized: IPartsNormalized = ArchetypeMassArithmetic.normalization(
    weights.map(([, value]: [string, number]): number => value),
  );
  return Object.fromEntries(
    weights.map(([id, w]: [string, number]): [string, number] => [
      id,
      ArchetypeMassArithmetic.ratio(
        mass,
        w,
        normalized.scale,
        normalized.total,
      ),
    ]),
  );
}

/* The parts' weights, normalized before they are summed. */
interface IPartsNormalized {
  /* The largest weight, which every weight is divided by. */
  scale: number;

  /* The sum of each weight divided by `scale`, dimensionless. */
  total: number;
}
