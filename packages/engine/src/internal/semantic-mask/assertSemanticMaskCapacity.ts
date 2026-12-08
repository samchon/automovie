import { AutoMovieEngineSemanticMaskMaxEntries } from "../../render/AutoMovieEngineSemanticMaskMaxEntries";

export function assertSemanticMaskCapacity(entities: number): void {
  if (entities > AutoMovieEngineSemanticMaskMaxEntries)
    throw new Error(
      `semantic mask needs ${entities} entries, above the bounded maximum ${AutoMovieEngineSemanticMaskMaxEntries}; derive one mask per building unit instead of one for the whole work`,
    );
}
