import type { IAutoMovieSoundKey } from "./IAutoMovieSoundKey";

/**
 * A value of a sound graph: constant, or keys by rising time with straight lines
 * between them. The first key holds before it and the last one after it. A list
 * has at least one key.
 */
export type AutoMovieSoundCurve = number | readonly IAutoMovieSoundKey[];
