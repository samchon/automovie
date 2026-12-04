import "@automovie/engine";
import type { AutoMovieArchetypeStorage } from "../../../furniture/AutoMovieArchetypeStorage";

/**
 * The drawn dimensions.
 */
export type Drawn = Partial<Record<AutoMovieArchetypeStorage.Dimension, number>>;
