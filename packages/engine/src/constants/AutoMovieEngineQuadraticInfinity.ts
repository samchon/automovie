import { QUADRATIC_INFINITY } from "../internal/quadratic-program/QUADRATIC_INFINITY";

/**
 * The interval endpoint the engine's conic expansion treats as unbounded.
 *
 * Assembly writes this signed sentinel for a null endpoint; admission requires
 * every authored coefficient and endpoint to have strictly smaller magnitude.
 * Conic expansion omits only unbounded sides. Changing this boundary requires
 * admission, assembly and expansion to agree. Repository history preserves the
 * preceding Clarabel bridge and its matching 1e30 convention.
 */
export const AutoMovieEngineQuadraticInfinity: number = QUADRATIC_INFINITY;
