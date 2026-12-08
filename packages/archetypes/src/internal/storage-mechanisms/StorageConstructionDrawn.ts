import "@automovie/engine";

import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";

/**
 * The drawn dimensions.
 */
export type StorageConstructionDrawn = Partial<Record<AutoMovieArchetypeStorage.Dimension, number>>;
