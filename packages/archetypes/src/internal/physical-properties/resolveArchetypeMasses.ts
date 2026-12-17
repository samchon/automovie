import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { IResolvedArchetypeMasses } from "./IResolvedArchetypeMasses";
import { ofMassArchetype } from "./ofMassArchetype";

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
  const entries: [string, number][] = [];
  const properties: AutoMovieArchetypeMass.IProperties = ofMassArchetype(
    parts,
    mass,
    density,
    shares,
    cells,
    entries,
  );
  return { properties, masses: Object.fromEntries(entries) };
}
