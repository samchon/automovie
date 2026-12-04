import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { IAutoMovieLoftChain } from "@automovie/interface";

import { COUNT } from "./COUNT";

/*
 * The ring at a height at uniform phases.
 * Parameter neck: The neck chain.
 * Parameter y: Height, mm.
 * Returns: The ring's points.
 */
export function ringAt(
  neck: IAutoMovieLoftChain,
  y: number,
): [number, number, number][] {
  return AutoMovieEngineLoftChain.ring(
    neck,
    y,
    Array.from(
      { length: COUNT },
      (_: unknown, i: number): number => (2 * Math.PI * i) / COUNT,
    ),
  );
}
