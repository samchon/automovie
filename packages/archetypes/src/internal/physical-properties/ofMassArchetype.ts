import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import { massArchetypeMassRecord } from "./massArchetypeMassRecord";
import { preparePlacedArchetypeSolids } from "./preparePlacedArchetypeSolids";
import { reducePlacedArchetypeSolids } from "./reducePlacedArchetypeSolids";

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
  return reducePlacedArchetypeSolids(
    mass,
    preparePlacedArchetypeSolids(parts, density, shares, cells, entries),
  );
}
