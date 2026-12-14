/*
 * Most refinement steps one call admits. Each level multiplies the quad count
 * by four, so six levels already turn every cage corner into 1,024 quads, more
 * than a render or measurement cage needs, and a larger level only lets one
 * call exhaust memory.
 */
export const MAX_LEVELS: number = 6;
