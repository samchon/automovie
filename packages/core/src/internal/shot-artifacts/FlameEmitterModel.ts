import type { IAutoMovieModel } from "@automovie/interface";

/**
 * A flame uses its registered model only to find the declared emitter.
 */
export type FlameEmitterModel = Pick<IAutoMovieModel, "id" | "affordances">;
