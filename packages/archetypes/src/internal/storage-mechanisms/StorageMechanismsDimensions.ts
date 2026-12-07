import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";

/**
 * Model dimensions in the legacy family's recorded units.
 */
export type StorageMechanismsDimensions = Partial<Record<AutoMovieArchetypeStorage.Dimension, number>>;
