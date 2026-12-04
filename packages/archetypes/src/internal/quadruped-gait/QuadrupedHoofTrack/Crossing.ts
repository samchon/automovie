import type { ICross } from "./ICross";

/**
 * Read a stance's crossover from its landing and release seconds, its signed
 * travel and its end.
 */
export type Crossing = (
  start: number,
  end: number,
  travel: number,
  fore: boolean,
) => ICross | undefined;
