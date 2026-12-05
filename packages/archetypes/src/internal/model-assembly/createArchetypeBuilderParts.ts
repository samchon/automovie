import type { IArchetypeBuilderParts } from "./IArchetypeBuilderParts";

/**
 * Start an empty part inventory for one builder.
 * Parameter archetype: Producer name used only in duplicate-id diagnostics.
 */
export function createArchetypeBuilderParts(
  archetype: string,
): IArchetypeBuilderParts {
  return {
    archetype,
    parts: [],
    materials: new Map(),
    density: {},
    shares: {},
    surfaces: {},
    cells: new Map(),
  };
}
