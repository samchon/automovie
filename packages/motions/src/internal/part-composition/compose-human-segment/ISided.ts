import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A value for each hand.
 */
export type ISided<T> = Readonly<Record<AutoMovieHumanSide, T>>;
