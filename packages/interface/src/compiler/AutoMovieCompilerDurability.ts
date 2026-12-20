/**
 * Stability of an input. A memo inherits the least stable read.
 *
 * See Salsa 72657530fc98, src/durability.rs lines 63–103.
 */
export type AutoMovieCompilerDurability = "low" | "medium" | "high";
