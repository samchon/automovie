import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";

/** Model supplying the fixed part order, solids and flexible line records. */
export type ISource = Pick<AutoMovieArchetype, "parts" | "convexCells" | "spans">;
